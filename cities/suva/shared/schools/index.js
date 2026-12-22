/*
  Suva's schools, one folder each with its school.js (name and level, matched to its grounds in
  OpenStreetMap by name). Add a school by adding its folder and one line here.
  Left out on purpose: universities and colleges past school age (USP, FNU, Fiji School of Medicine).
*/
import * as cathedralSecondarySchool from '../../wards/suva-cbd/buildings/schools/cathedral-secondary-school/school.js';
import * as davGirlsCollege from '../../wards/samabula/buildings/schools/dav-girls-college/school.js';
import * as deenbandhuPrimarySchool from '../../wards/suva-cbd/buildings/schools/deenbandhu-primary-school/school.js';
import * as draibaPrimarySchool from '../../wards/muanikau/buildings/schools/draiba-primary-school/school.js';
import * as dudleyHighSchool from '../../wards/suva-cbd/buildings/schools/dudley-high-school/school.js';
import * as gospelPrimaryAndHighSchools from '../../wards/samabula/buildings/schools/gospel-primary-and-high-schools/school.js';
import * as holyTrinityAnglicanPrimarySchool from '../../wards/suva-cbd/buildings/schools/holy-trinity-anglican-primary-school/school.js';
import * as indiraGandhiMemorialPrimarySchool from '../../wards/samabula/buildings/schools/indira-gandhi-memorial-primary-school/school.js';
import * as jaiNarayanCollege from '../../wards/samabula/buildings/schools/jai-narayan-college/school.js';
import * as mgmHighSchool from '../../wards/muanikau/buildings/schools/mgm-high-school/school.js';
import * as mgmPrimarySchool from '../../wards/muanikau/buildings/schools/mgm-primary-school/school.js';
import * as maristBrothersHighSchool from '../../wards/suva-cbd/buildings/schools/marist-brothers-high-school/school.js';
import * as maristPrimarySchool from '../../wards/suva-cbd/buildings/schools/marist-primary-school/school.js';
import * as nehruPrimarySchool from '../../wards/suva-cbd/buildings/schools/nehru-primary-school/school.js';
import * as saintAnnesPrimarySchool from '../../wards/suva-cbd/buildings/schools/saint-annes-primary-school/school.js';
import * as saintJosephsHighSchool from '../../wards/tamavua/buildings/schools/saint-josephs-high-school/school.js';
import * as suvaGrammarSchool from '../../wards/muanikau/buildings/schools/suva-grammar-school/school.js';
import * as suvaMethodistPrimarySchool from '../../wards/suva-cbd/buildings/schools/suva-methodist-primary-school/school.js';

export const SCHOOLS = [cathedralSecondarySchool, davGirlsCollege, deenbandhuPrimarySchool, draibaPrimarySchool, dudleyHighSchool, gospelPrimaryAndHighSchools, holyTrinityAnglicanPrimarySchool, indiraGandhiMemorialPrimarySchool, jaiNarayanCollege, mgmHighSchool, mgmPrimarySchool, maristBrothersHighSchool, maristPrimarySchool, nehruPrimarySchool, saintAnnesPrimarySchool, saintJosephsHighSchool, suvaGrammarSchool, suvaMethodistPrimarySchool].map(m => m.meta);
