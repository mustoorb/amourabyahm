import { ahmProject, ahmResult, ahmSettings } from './ahm.js';
import { location } from './location.js';
import { photo } from './photo.js';
import { story } from './story.js';
import { videoEmbed } from './videoEmbed.js';

export const schemaTypes = [story, photo, videoEmbed, location, ahmSettings, ahmResult, ahmProject];
