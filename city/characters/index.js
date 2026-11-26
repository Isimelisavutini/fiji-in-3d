/*
  The character catalogue. Each character has its own file and exports meta and build({ seed }).
    uniformed/police          police officers
    uniformed/civil-servants  public service office workers
    civilians/adults          men and women
    civilians/family          mom and dad (walk with the children for a family group)
    civilians/children        boys and girls
  All of them share the body in shared/human.js. The built group has userData.walk(t, speed).
*/
import * as policeMan from './uniformed/police/police-officer-man.js';
import * as policeWoman from './uniformed/police/police-officer-woman.js';
import * as civilServantMan from './uniformed/civil-servants/civil-servant-man.js';
import * as civilServantWoman from './uniformed/civil-servants/civil-servant-woman.js';
import * as man from './civilians/adults/man.js';
import * as woman from './civilians/adults/woman.js';
import * as dad from './civilians/family/dad.js';
import * as mom from './civilians/family/mom.js';
import * as boy from './civilians/children/boy.js';
import * as girl from './civilians/children/girl.js';

export const CHARACTERS = {
  'uniformed/police': [policeMan, policeWoman],
  'uniformed/civil-servants': [civilServantMan, civilServantWoman],
  'civilians/adults': [man, woman],
  'civilians/family': [dad, mom],
  'civilians/children': [boy, girl]
};
export const ALL_CHARACTERS = Object.values(CHARACTERS).flat();
export const FAMILY = { dad, mom, boy, girl };
