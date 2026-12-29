/** https://script.google.com/macros/s/…/exec, or '' */
export const finderLink = (v) => (/^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.exec(String(v || '').trim()) || [''])[0];
