// Just for fun: who plays for half an hour without a break gets a visit from two agents. The agency is made up, and nothing is reported to anybody.
// The shift: { since: first touch, last: latest touch, visits: how many half hours the agents have mentioned }, in milliseconds.
export const HALF = 30 * 60e3, BREAK = 5 * 60e3;
export const touch = (q, now) => !q || now - q.last > BREAK ? { since: now, last: now, visits: 0 } : { ...q, last: now };   // a break starts a new shift
const halves = (q, now) => Math.floor((now - q.since) / HALF);
export const due = (q, now) => !!q && halves(q, now) > q.visits && now - q.last > 1500 && now - q.last < 15e3;   // between two moves, and only while somebody is there
export const visit = (q, now) => ({ ...q, visits: halves(q, now) });
const SAYS = [
  ['We are watching you', 'Stop what you are doing. Put the floppy down and step away from the keyboard. Slowly.'],
  ['You again', 'We told you to stop. Drink some water, look out of the window. The truth is out there. So is the sun.'],
  ['Off the record', 'Our bosses have gone home. How do you get chains that long? Asking for a friend.'],
];
export const says = visits => SAYS[Math.min(visits, SAYS.length) - 1];
