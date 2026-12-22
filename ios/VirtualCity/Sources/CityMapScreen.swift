import CoreLocation
import SwiftUI

struct CityMapScreen: View {
    private enum Panel: String, Identifiable {
        case cities, menu, steps
        var id: Self { self }
    }

    private struct FailedSelection {
        let place: CityPlace
        let directions: Bool
        let startDirections: Bool
    }

    @State private var map = CityMapSession()
    @State private var location = MapLocation()
    @State private var panel: Panel?
    @State private var notice: String?
    @State private var failedSelection: FailedSelection?
    @State private var showLocationConsent = false
    @State private var showLocationSettings = false
    @State private var locationShown = false
    @State private var permissionMode: MapLocation.Mode?
    @State private var trip: DriveTrip?
    @State private var selectionID = UUID()
    @State private var loadingPlace: String?
    @State private var waitingForOrigin = false
    @State private var originIssue: String?
    @Environment(\.scenePhase) private var scenePhase
    @State private var mapID = UUID()
    @State private var query = ""
    @FocusState private var searching: Bool
    @Environment(\.openURL) private var openURL

    private var cities: [CityPlace] {
        map.places.filter(\.isCity)
    }

    private var results: [CityPlace] {
        guard searching else { return [] }
        let term = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !term.isEmpty else { return [] }
        // Exact names first, then initials ("cwm", "mhcc") and word starts, then any name that contains the text.
        return PlaceSearch.rank(map.places, query: term, limit: 10) { $0.name }
    }

    var body: some View {
        CityScreen(url: CityWebView.home, map: map)
            .id(mapID)
            .overlay {
                if let loadingPlace {
                    ProgressView("Loading \(loadingPlace)…")
                        .padding(14)
                        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12))
                        .allowsHitTesting(false)
                }
            }
            .overlay(alignment: .top) { searchResults }
            .safeAreaInset(edge: .top, spacing: 0) {
                if let trip, trip.stage == .drive {
                    TripTurnBanner(trip: trip, mapReady: map.isReady, approximate: location.isApproximate)
                }
                else { searchBar }
            }
            .safeAreaInset(edge: .bottom, spacing: 0) {
                if let trip, !searching { tripPanel(trip) }
                else {
                    VStack(alignment: .leading, spacing: 4) {
                        if !searching { followCard }
                        bottomBar
                    }
                }
            }
            .onChange(of: location.fix) { _, fix in
                if let fix { updateLocation(fix) }
            }
            .onChange(of: location.issue) { _, issue in
                if let issue { handleLocationIssue(issue) }
            }
            .onChange(of: scenePhase) { _, phase in
                if phase == .background {
                    location.setForeground(false)
                    trip?.pauseGPS()
                    locationShown = false
                    Task { await map.removeLocation() }
                } else if phase == .active {
                    location.setForeground(true)
                }
            }
            .onChange(of: map.isReady) { _, ready in
                if ready, let trip, trip.destination.point.inSuva {
                    Task {
                        // after arrival only the pin stays, as when the trip finished
                        await map.drawTrip(points: trip.stage == .arrived ? [] : trip.route?.points ?? [],
                                           pin: trip.destination.point,
                                           frame: trip.stage == .plan)
                        if trip.stage == .drive, let fix = location.recentFix { updateLocation(fix) }
                    }
                } else if !ready {
                    clearSearch()
                    selectionID = UUID()
                    loadingPlace = nil
                    failedSelection = nil
                    locationShown = false
                    if location.mode == .follow { location.stop(clear: true) }
                    trip?.pauseGPS()
                }
            }
            .sheet(item: $panel) { item in
                NavigationStack {
                    switch item {
                    case .cities: cityPicker
                    case .menu: mapMenu
                    case .steps: tripSteps
                    }
                }
            }
            .alert("Use your location?", isPresented: $showLocationConsent) {
                Button("Allow") {
                    if let permissionMode { location.request(permissionMode) }
                    permissionMode = nil
                }
                Button("Don’t Allow", role: .cancel) {
                    permissionMode = nil
                    if waitingForOrigin {
                        waitingForOrigin = false
                        originIssue = "You can use Suva Bus Station to preview a trip."
                    }
                    if trip?.stage == .drive { trip?.stage = .plan }
                }
            } message: {
                Text("Show your position, follow you, or guide a trip while Virtual City is open.")
            }
            .alert("Location access is off", isPresented: $showLocationSettings) {
                Button("Open Settings") {
                    if let url = URL(string: UIApplication.openSettingsURLString) { openURL(url) }
                }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("Allow location while using Virtual City to show your position.")
            }
            .alert("Couldn’t load \(failedSelection?.place.name ?? "town")", isPresented: Binding(
                get: { failedSelection != nil },
                set: { if !$0 { failedSelection = nil } }
            )) {
                Button("Try Again") {
                    if let retry = failedSelection {
                        failedSelection = nil
                        select(retry.place, directions: retry.directions, startDirections: retry.startDirections)
                    }
                }
                Button("Cancel", role: .cancel) { failedSelection = nil }
            } message: {
                Text("Your current map is still open. Check your connection and try again.")
            }
            .alert("Virtual City", isPresented: Binding(
                get: { notice != nil },
                set: { if !$0 { notice = nil } }
            )) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(notice ?? "")
            }
    }

    private var searchBar: some View {
        HStack(spacing: 10) {
            Image(systemName: "magnifyingglass")
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
            TextField("Search places or streets", text: $query)
                .focused($searching)
                .autocorrectionDisabled()
                .submitLabel(.search)
                .onSubmit { if let first = results.first { select(first) } }
                .disabled(!map.isReady)
            if !query.isEmpty {
                Button {
                    query = ""
                } label: {
                    Image(systemName: "xmark.circle.fill").foregroundStyle(.secondary)
                }
                .accessibilityLabel("Clear search")
            }
            if searching {
                Button("Cancel", action: clearSearch)
            }
        }
        .padding(.horizontal, 14)
        .frame(minHeight: 46)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
        .padding(.horizontal, 12)
        .padding(.vertical, 6)
    }

    @ViewBuilder private var searchResults: some View {
        if searching && !query.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            ScrollView {
                if results.isEmpty {
                    Text("No matching places")
                        .foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        .padding(.horizontal, 14)
                } else {
                    VStack(spacing: 0) {
                        ForEach(results) { place in
                            HStack(spacing: 8) {
                                Button { select(place) } label: {
                                    Label(place.name, systemImage: place.isShowcase ? "cube" : "mappin")
                                        .frame(maxWidth: .infinity, minHeight: 48, alignment: .leading)
                                        .contentShape(Rectangle())
                                }
                                .buttonStyle(.plain)
                                if !place.isShowcase {
                                    Button {
                                        select(place, startDirections: true)
                                    } label: {
                                        Text("Directions")
                                            .font(.subheadline.weight(.semibold))
                                            .frame(minHeight: 44)
                                    }
                                    .accessibilityLabel("Directions to \(place.name)")
                                }
                            }
                            .padding(.horizontal, 14)
                            if place.id != results.last?.id { Divider().padding(.leading, 14) }
                        }
                    }
                }
            }
            .frame(maxHeight: min(300, CGFloat(max(1, results.count)) * 52))
            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
            .padding(.horizontal, 12)
        }
    }

    private var bottomBar: some View {
        VStack(spacing: 0) {
            Divider()
            HStack(spacing: 0) {
                bottomButton("Select City", icon: "map") { open(.cities) }
                    .disabled(!map.isReady)
                bottomButton("Locate Me", icon: "location") {
                    clearSearch()
                    if location.mode == .follow, let fix = location.recentFix {
                        Task { _ = await showFix(fix, recenter: true) }
                    } else {
                        requestLocation(.once)
                    }
                }
                .disabled(!map.isReady || location.isLocating)
                bottomButton("Menu", icon: "line.3.horizontal") { open(.menu) }
            }
            Text("© OpenStreetMap · Copernicus DEM")
                .font(.caption2)
                .foregroundStyle(.secondary)
                .padding(.bottom, 4)
        }
        .background(.regularMaterial)
    }

    private func bottomButton(_ title: String, icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 4) {
                if title == "Locate Me" && location.isLocating {
                    ProgressView().controlSize(.small)
                } else {
                    Image(systemName: icon).font(.title3)
                }
                Text(title).font(.caption.weight(.semibold))
            }
            .frame(maxWidth: .infinity, minHeight: 54)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(Color.accentColor)
    }

    private var cityPicker: some View {
        List(cities) { place in
            Button(place.id == "Downtown: Victoria Parade" ? "Suva" : place.name) { select(place, directions: false) }
        }
        .navigationTitle("Select City")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { closePanel }
    }

    private var mapMenu: some View {
        List {
            Section("Map features") {
                Button {
                    panel = nil
                    Task {
                        if !(await map.streetLevel()) { notice = "Street level is unavailable right now." }
                    }
                } label: {
                    Label("Street level", systemImage: "eye")
                }
                .disabled(!map.isReady)
                ForEach(MapLayer.allCases, id: \.self) { layer in
                    LayerToggle(layer: layer, map: map)
                }
                Button {
                    panel = nil
                    mapID = UUID()
                } label: {
                    Label("Reload map", systemImage: "arrow.clockwise")
                }
            }
            Section("Showcases") {
                ForEach(map.places.filter(\.isShowcase)) { place in
                    Button(place.name) { select(place) }
                }
                NavigationLink("Model showroom") {
                    infoPage("Model showroom", url: CityWebView.home.appending(path: "showroom.html"))
                }
            }
            Section("About") {
                NavigationLink("Map credits") {
                    List {
                        Link("© OpenStreetMap contributors", destination: URL(string: "https://www.openstreetmap.org/copyright")!)
                        Link("Suva pilot road data · ODbL 1.0", destination: URL(string: "https://opendatacommons.org/licenses/odbl/1-0/")!)
                        Text("Heights: Copernicus DEM © DLR e.V., Airbus DS, EU/ESA")
                        Text("Game © Gonerogo Foundation Trust. All rights reserved.")
                    }
                    .navigationTitle("Map credits")
                }
                NavigationLink("Privacy Policy") {
                    infoPage("Privacy Policy", url: CityWebView.origin.appending(path: "privacy", directoryHint: .isDirectory))
                }
                NavigationLink("Terms of Use") {
                    infoPage("Terms of Use", url: CityWebView.origin.appending(path: "terms", directoryHint: .isDirectory))
                }
            }
        }
        .navigationTitle("Menu")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { closePanel }
    }

    private var closePanel: some ToolbarContent {
        ToolbarItem(placement: .confirmationAction) {
            Button("Done") { panel = nil }
        }
    }

    private func infoPage(_ title: String, url: URL) -> some View {
        CityScreen(url: url)
            .navigationTitle(title)
            .navigationBarTitleDisplayMode(.inline)
    }

    private func open(_ item: Panel) {
        clearSearch()
        panel = item
    }

    private func clearSearch() {
        searching = false
        query = ""
    }

    private func select(_ place: CityPlace, directions: Bool = true, startDirections: Bool = false) {
        clearSearch()
        panel = nil
        failedSelection = nil
        endTrip()
        if location.mode == .follow {
            location.stop(clear: true)
            locationShown = false
            Task { await map.removeLocation() }
        }
        let selection = UUID()
        selectionID = selection
        let needsCoverageOnly = startDirections && place.townPoint?.inSuva == false
        if place.isTown && !needsCoverageOnly { loadingPlace = place.name }
        Task {
            let result = await map.show(place, moveCamera: !needsCoverageOnly)
            guard selectionID == selection else { return }
            loadingPlace = nil
            guard result.shown else {
                if place.isTown {
                    failedSelection = FailedSelection(place: place, directions: directions, startDirections: startDirections)
                } else {
                    notice = "This place is unavailable right now."
                }
                return
            }
            guard directions, !place.isShowcase else { return }
            guard let point = result.point else {
                notice = "Directions couldn’t find a map position for \(place.name). Try selecting it again."
                return
            }
            let destination = TripDestination(place: place, point: point)
            let selectedTrip = DriveTrip(destination: destination)
            trip = selectedTrip
            if !needsCoverageOnly { await map.drawTrip(pin: point) }
            if startDirections, trip === selectedTrip { openDirections(for: selectedTrip) }
        }
    }

    private func openDirections(for trip: DriveTrip) {
        trip.stage = .plan
        guard trip.destination.point.inSuva else { return }
        let here = location.recentFix.map { CityPoint($0.coordinate) }
        chooseOrigin(here?.inSuva == true ? .current : .busStation)
    }

    @ViewBuilder private var followCard: some View {
        if map.isReady && (locationShown || location.mode == .follow) {
            VStack(alignment: .leading, spacing: 2) {
                Label(location.mode == .follow ? (location.issue == .weakSignal ? "Weak GPS signal" : "Following you")
                      : "Location centered", systemImage: "location.fill")
                    .font(.caption.weight(.semibold))
                if let fix = location.recentFix {
                    Text("GPS accuracy ±\(Int(fix.horizontalAccuracy.rounded())) m")
                        .font(.caption2).foregroundStyle(.secondary)
                } else if location.isLocating {
                    Text("Finding your location…").font(.caption2).foregroundStyle(.secondary)
                }
                Button(location.mode == .follow ? "Stop following" : "Follow Me") {
                    if location.mode == .follow { location.stop() }
                    else { requestLocation(.follow) }
                }
                .font(.subheadline.weight(.semibold))
                .frame(minHeight: 44, alignment: .leading)
            }
            .padding(.horizontal, 12)
            .padding(.top, 8)
            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
            .padding(.leading, 12)
        }
    }

    private func tripPanel(_ trip: DriveTrip) -> some View {
        TripBottomPanel(trip: trip, waitingForOrigin: waitingForOrigin, originIssue: originIssue) {
            openDirections(for: trip)
        } changeOrigin: { origin in
            chooseOrigin(origin)
        } start: {
            guard map.isReady, !trip.calculating, !waitingForOrigin, trip.route != nil else { return }
            trip.start()
            requestLocation(.drive)
        } recenter: {
            if let fix = location.recentFix { Task { _ = await showFix(fix, recenter: true, driving: true) } }
        } close: {
            endTrip()
        } viewPlace: {
            select(trip.destination.place, directions: false)
        } showSteps: {
            panel = .steps
        }
    }

    private var tripSteps: some View {
        List(trip?.route?.steps ?? []) { step in
            VStack(alignment: .leading, spacing: 4) {
                Label(step.text, systemImage: step.icon)
                Text(step.at == 0 ? "Start" : "\(TripDisplay.metres(step.at)) from start")
                    .font(.caption).foregroundStyle(.secondary)
            }
        }
        .navigationTitle("Driving steps")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { closePanel }
    }

    private func chooseOrigin(_ origin: DriveTrip.Origin) {
        guard let trip, trip.stage == .plan else { return }
        trip.stop()
        trip.origin = origin
        originIssue = nil
        waitingForOrigin = false
        if origin == .busStation {
            if location.mode == .once { location.stop() }
            Task { await plan(trip, from: CityPoint(x: -1040, z: -568)) }
        } else if let fix = location.recentFix, fix.horizontalAccuracy <= 50 {
            Task { await plan(trip, from: CityPoint(fix.coordinate)) }
        } else {
            waitingForOrigin = true
            requestLocation(.once)
        }
    }

    private func plan(_ trip: DriveTrip, from point: CityPoint) async {
        guard self.trip === trip, trip.stage == .plan else { return }
        await trip.calculate(from: point)
        guard self.trip === trip, trip.stage == .plan, !waitingForOrigin else { return }
        await map.drawTrip(points: trip.route?.points ?? [], pin: trip.destination.point, frame: true)
    }

    private func endTrip() {
        selectionID = UUID()
        loadingPlace = nil
        if trip?.stage == .drive || trip?.stage == .arrived || waitingForOrigin {
            location.stop(clear: true)
            locationShown = false
            Task { await map.removeLocation() }
        }
        trip?.stop()
        trip = nil
        waitingForOrigin = false
        originIssue = nil
        Task { await map.drawTrip() }
    }

    private func requestLocation(_ mode: MapLocation.Mode) {
        if location.denied {
            handleLocationIssue(.permission)
        } else if location.needsPermission {
            permissionMode = mode
            showLocationConsent = true
        } else {
            location.request(mode)
        }
    }

    private func showFix(_ fix: CLLocation, recenter: Bool, driving: Bool = false) async -> Bool? {
        await map.locate(latitude: fix.coordinate.latitude, longitude: fix.coordinate.longitude,
                         accuracy: fix.horizontalAccuracy, recenter: recenter, driving: driving,
                         course: fix.courseAccuracy >= 0 && fix.speed >= 2 ? fix.course : -1)
    }

    private func updateLocation(_ fix: CLLocation) {
        if waitingForOrigin, let trip {
            waitingForOrigin = false
            if fix.horizontalAccuracy > 50 {
                originIssue = "Precise location is unavailable. Try again or change the starting point."
                return
            }
            Task { await plan(trip, from: CityPoint(fix.coordinate)) }
            return
        }
        if let trip, trip.stage == .drive {
            guard map.isReady else { return }
            Task {
                if fix.horizontalAccuracy <= 50 { _ = await showFix(fix, recenter: true, driving: true) }
                guard self.trip === trip, trip.stage == .drive, map.isReady else { return }
                let updated = await trip.update(fix)
                guard self.trip === trip else { return }
                if updated {
                    await map.drawTrip(points: trip.route?.points ?? [], pin: trip.destination.point)
                }
                if trip.stage == .arrived {
                    location.stop(clear: true)
                    await map.drawTrip(pin: trip.destination.point)
                }
            }
            return
        }
        guard trip == nil else { return }
        Task {
            switch await showFix(fix, recenter: true) {
            case true?: locationShown = true
            case false?:
                location.stop(clear: true)
                locationShown = false
                await map.removeLocation()
                notice = "Your location is outside the current Viti Levu map."
            case nil: break
            }
        }
    }

    private func handleLocationIssue(_ issue: MapLocation.Issue) {
        if waitingForOrigin {
            waitingForOrigin = false
            originIssue = issue == .permission ? "Location access is off. You can use Suva Bus Station."
                : "Location couldn’t be found. Try again or change the starting point."
        }
        if issue == .permission {
            showLocationSettings = true
            if trip?.stage == .drive { trip?.stage = .plan }
        } else if trip?.stage == .drive {
            trip?.pauseGPS()
        } else if trip == nil, location.mode == nil {
            notice = "Your location couldn’t be found. Try again."
        }
    }
}

private struct LayerToggle: View {
    let layer: MapLayer
    let map: CityMapSession

    var body: some View {
        let enabled = map.layers.contains(layer)
        Toggle(layer.title, isOn: Binding(
            get: { enabled },
            set: { map.changeLayer(layer, enabled: $0) }
        ))
        .disabled(!map.isReady || map.updatingLayers.contains(layer))
    }
}
