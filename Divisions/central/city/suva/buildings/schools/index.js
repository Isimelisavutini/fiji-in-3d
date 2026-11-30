/*
  Suva's schools, one folder each with its school.js (name and level, matched to its grounds in
  OpenStreetMap by name). Add a school by adding its folder and one line here.
  Left out on purpose: universities and colleges past school age (USP, FNU, Fiji School of Medicine).
*/
import * as cathedralSecondarySchool from './cathedral-secondary-school/school.js';
import * as davGirlsCollege from './dav-girls-college/school.js';
import * as deenbandhuPrimarySchool from './deenbandhu-primary-school/school.js';
import * as draibaPrimarySchool from './draiba-primary-school/school.js';
import * as dudleyHighSchool from './dudley-high-school/school.js';
import * as gospelPrimaryAndHighSchools from './gospel-primary-and-high-schools/school.js';
import * as holyTrinityAnglicanPrimarySchool from './holy-trinity-anglican-primary-school/school.js';
import * as indiraGandhiMemorialPrimarySchool from './indira-gandhi-memorial-primary-school/school.js';
import * as jaiNarayanCollege from './jai-narayan-college/school.js';
import * as mgmHighSchool from './mgm-high-school/school.js';
import * as mgmPrimarySchool from './mgm-primary-school/school.js';
import * as maristBrothersHighSchool from './marist-brothers-high-school/school.js';
import * as maristPrimarySchool from './marist-primary-school/school.js';
import * as nehruPrimarySchool from './nehru-primary-school/school.js';
import * as saintAnnesPrimarySchool from './saint-annes-primary-school/school.js';
import * as saintJosephsHighSchool from './saint-josephs-high-school/school.js';
import * as suvaGrammarSchool from './suva-grammar-school/school.js';
import * as suvaMethodistPrimarySchool from './suva-methodist-primary-school/school.js';

export const SCHOOLS = [cathedralSecondarySchool, davGirlsCollege, deenbandhuPrimarySchool, draibaPrimarySchool, dudleyHighSchool, gospelPrimaryAndHighSchools, holyTrinityAnglicanPrimarySchool, indiraGandhiMemorialPrimarySchool, jaiNarayanCollege, mgmHighSchool, mgmPrimarySchool, maristBrothersHighSchool, maristPrimarySchool, nehruPrimarySchool, saintAnnesPrimarySchool, saintJosephsHighSchool, suvaGrammarSchool, suvaMethodistPrimarySchool].map(m => m.meta);
