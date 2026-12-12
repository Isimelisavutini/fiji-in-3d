import SwiftUI

struct TripTurnBanner: View {
    let trip: DriveTrip
    let mapReady: Bool
    var approximate = false

    var body: some View {
        let step = trip.nextStep
        let paused = !mapReady || trip.waitingForGPS || trip.offRoute || trip.error != nil || trip.calculating
        let title = !mapReady ? "Map unavailable" : trip.calculating ? "Updating route…" : trip.waitingForGPS ? "Waiting for GPS"
            : trip.offRoute ? "Off route" : TripDisplay.metres(max(0, (step?.at ?? 0) - trip.travelled))
        let detail = !mapReady ? "Guidance paused until the 3D map reloads."
            : trip.error ?? (trip.waitingForGPS ? (approximate
                                    ? "Precise Location is off. Turn it on in Settings › Virtual City › Location."
                                    : "Guidance paused until your location is accurate.")
                                   : trip.offRoute ? "Looking for a new route."
                                   : step?.text ?? "Follow the highlighted route.")
        HStack(spacing: 14) {
            Image(systemName: paused ? "location.slash" : step?.icon ?? "arrow.up")
                .font(.title2.bold())
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.title2.bold()).monospacedDigit()
                Text(detail).font(.subheadline.weight(.medium))
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .foregroundStyle(.white)
        .background(Color(red: 0.04, green: 0.30, blue: 0.55), in: RoundedRectangle(cornerRadius: 16))
        .padding(.horizontal, 12)
        .padding(.vertical, 6)
    }
}

struct TripBottomPanel: View {
    let trip: DriveTrip
    let waitingForOrigin: Bool
    let originIssue: String?
    let directions: () -> Void
    let changeOrigin: (DriveTrip.Origin) -> Void
    let start: () -> Void
    let recenter: () -> Void
    let close: () -> Void
    let viewPlace: () -> Void
    let showSteps: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if trip.stage == .drive {
                driving
            } else {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(trip.stage == .arrived ? "You’ve arrived" : trip.destination.name)
                            .font(.title3.bold())
                            .accessibilityAddTraits(.isHeader)
                        if trip.stage == .arrived {
                            Text(trip.destination.name).font(.subheadline).foregroundStyle(.secondary)
                        } else if trip.destination.point.inSuva {
                            Text("Suva").font(.subheadline).foregroundStyle(.secondary)
                        }
                    }
                    Spacer(minLength: 8)
                    if trip.stage != .arrived {
                        Button("Close", systemImage: "xmark.circle.fill", action: close)
                            .labelStyle(.iconOnly)
                            .font(.title3)
                            .frame(width: 44, height: 44)
                            .accessibilityLabel("Close trip panel")
                    }
                }
                switch trip.stage {
                case .place:
                    primary("Directions", icon: "point.topleft.down.to.point.bottomright.curvepath", action: directions)
                case .plan:
                    if trip.destination.point.inSuva { preview }
                    else {
                        Label("Driving directions are available within Suva for this test.",
                              systemImage: "map")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                        if trip.destination.place.isTown {
                            primary("View 3D map", icon: "map", action: viewPlace)
                        }
                    }
                case .arrived:
                    Text("Guidance ended near the destination.").font(.footnote).foregroundStyle(.secondary)
                    primary("Back to map", icon: "map", action: close)
                case .drive:
                    EmptyView()
                }
            }
            Text("© OpenStreetMap contributors · Copernicus DEM")
                .font(.caption2)
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 9)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.regularMaterial)
    }

    private var preview: some View {
        VStack(alignment: .leading, spacing: 8) {
            Menu {
                ForEach(DriveTrip.Origin.allCases) { origin in
                    Button(origin.rawValue) { changeOrigin(origin) }
                }
            } label: {
                HStack {
                    Label(trip.origin.rawValue, systemImage: "location")
                    Spacer()
                    Text("Change").font(.subheadline)
                }
                .frame(minHeight: 44)
            }
            .accessibilityLabel("Starting point, \(trip.origin.rawValue)")
            if trip.calculating || waitingForOrigin {
                ProgressView(waitingForOrigin ? "Finding your location…" : "Finding a driving route…")
            } else if let message = originIssue ?? trip.error {
                Text(message).font(.footnote).foregroundStyle(.secondary)
            } else if let route = trip.route {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Label("Drive", systemImage: "car").font(.subheadline.weight(.semibold))
                    Spacer(minLength: 0)
                    Text(TripDisplay.time(route.seconds)).font(.title3.bold())
                    Text(TripDisplay.metres(route.distance)).foregroundStyle(.secondary)
                }
                if route.destinationOffset >= 30 {
                    Text("Route ends at the nearest mapped road to the destination.")
                        .font(.caption).foregroundStyle(.secondary)
                }
                HStack {
                    Text("Suva pilot · Estimated time").font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Button("Steps", action: showSteps).font(.subheadline.weight(.semibold))
                        .frame(minHeight: 44)
                }
                primary("Start trip", icon: "location.fill", action: start)
            }
        }
    }

    private var driving: some View {
        VStack(spacing: 8) {
            if trip.waitingForGPS || trip.offRoute {
                Text("Trip estimates paused").font(.footnote).foregroundStyle(.secondary)
            } else {
                HStack(spacing: 16) {
                    metric(TripDisplay.time(trip.remainingSeconds), title: "Remaining")
                    metric(TripDisplay.metres(trip.remaining), title: "Distance")
                    metric(Date().addingTimeInterval(trip.remainingSeconds).formatted(date: .omitted, time: .shortened), title: "Arrival")
                }
            }
            HStack {
                Button {
                    trip.voiceEnabled.toggle()
                } label: {
                    Image(systemName: trip.voiceEnabled ? "speaker.wave.2.fill" : "speaker.slash")
                        .frame(minWidth: 44, minHeight: 44)
                }
                .accessibilityLabel(trip.voiceEnabled ? "Mute voice guidance" : "Enable voice guidance")
                Button(action: recenter) {
                    Image(systemName: "location.fill").frame(minWidth: 44, minHeight: 44)
                }
                .accessibilityLabel("Recenter map")
                Spacer()
                Button("End trip", role: .destructive, action: close)
                    .fontWeight(.semibold)
                    .padding(.horizontal, 8)
                    .frame(minHeight: 44)
            }
        }
    }

    private func metric(_ value: String, title: String) -> some View {
        VStack(spacing: 1) {
            Text(value).font(.headline).monospacedDigit()
            Text(title).font(.caption).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
    }

    private func primary(_ label: String, icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Label(label, systemImage: icon)
                .font(.headline)
                .frame(maxWidth: .infinity, minHeight: 38)
        }
        .buttonStyle(.borderedProminent)
        .buttonBorderShape(.roundedRectangle(radius: 12))
    }
}
