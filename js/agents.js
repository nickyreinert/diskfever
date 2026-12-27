// The screen time reminder: who plays without a break for as long as the settings say has somebody on their trail. All of them are made up, and nothing is reported to anybody.
// The shift: { since: first touch, last: latest touch, from: since when the next reminder is being timed, visits: how many there were }, in milliseconds.
export const BREAK = 5 * 60e3;
// from: when the time until the next reminder began. It starts over after a rest as long as the settings say. A shorter one only stops the clock: being away for more than BREAK does not count as playing, but ends the sitting (since).
export const touch = (q, now, rest) => !q || now - q.last > rest ? { since: now, from: now, last: now, visits: 0 } : now - q.last > BREAK ? { ...q, since: now, from: q.from + now - q.last, last: now } : { ...q, last: now };
export const due = (q, now, every) => !!q && every > 0 && now - q.from >= every && now - q.last > 1500 && now - q.last < 15e3;   // every: 0 is off. Between two moves, and only while somebody is there
export const visit = (q, now) => ({ ...q, from: now, visits: q.visits + 1 });
// Who can catch the player, with a nod to the films and series of the 90s. art: the scene in trail.js.
export const HUNTERS = [
  { art: 'ufo', head: 'They have a file on you', text: 'Agents Muller and Scaly opened it an hour after midnight. Lights over the woods, a blurry photo, and your modem. The truth is out there, and they are close to it.' },
  { art: 'seal', head: 'A letter with a golden seal', text: 'Heavy paper, and only one sentence: we know about the floppies. Signed by the Bureau of Suspicious Swapping. Fidelity, bravery, defragmentation.' },
  { art: 'eagle', head: 'The eagle listens', text: 'No Such Agency does not exist, so nobody there has read your messages. They would only like to know who Atto is, and why he sends you so many tiles.' },
  { art: 'flash', head: 'Somebody asks around', text: 'The Men in Beige went from door to door in your street today. Nobody can remember them. Whatever you do, do not look into the little red light.' },
  { art: 'rain', head: 'The phone rings', text: 'A calm voice calls you Mister Undersun. The man is in the building. He is also in the lift, and at the back door. There is no tile.' },
  { art: 'curtain', head: 'One more coffee', text: 'The Special Agent has ordered another one, black as midnight, and a second cherry pie. He only does that when he is very close. The tiles are not what they seem.' },
  { art: 'chrome', head: 'Have you seen this hacker?', text: 'A policeman shows your picture in every arcade in town. He is polite, he never blinks, and he walks through the bars of the gate. He will be back.' },
  { art: 'wanted', head: 'Roadblocks everywhere', text: 'The Marshal wants every drive, every folder and every doghouse searched, fifteen miles around. You did not do it? He does not care.' },
  { art: 'tape', head: 'A tape in the letterbox', text: 'Somebody has accepted an impossible mission: you. He already hangs from the ceiling above the server. This tape destroys itself in five seconds.' },
  { art: 'barrel', head: 'A stranger at the bar', text: 'Dinner jacket, good manners, and a watch with a laser in it. His drink was shaken, not swapped. He asked for you by name.' },
  { art: 'dino', head: 'Ah ah ah!', text: 'The power is back on in the park, and you did not say the magic word. The water in your glass trembles. Something has learned how to open doors.' },
  { art: 'skull', head: 'They know your handle', text: 'The Secret Floppy Service raided three dorm rooms this morning. All of them were the wrong ones. Hack the planet, but the list is getting shorter.' },
  { art: 'van', head: 'A van across the street', text: 'It says Flowers on the side, and it has three aerials. The florist has never heard of it. The two men in there have been eating the same sandwich since Tuesday. Too many secrets.' },
  { art: 'sky', head: 'You are on the air', text: 'A lamp has fallen out of the sky, and your neighbour has said the same sentence twice today. In case we do not see you: good afternoon, good evening and good night.' },
  { art: 'dish', head: 'The dish turns', text: 'The big ear in the mountains used to listen to the stars. Tonight it points at your window, and it waits for the next sound of your modem.' },
  { art: 'bus', head: 'The bus is back', text: 'It cannot stop, so it circles around your block, never below 50. They wave each time, and each time somebody writes something down.' },
  { art: 'licence', head: 'Somebody is at the door', text: 'A gentleman from the TV licence office. He heard a modem, he says. And where there is a modem, there is a screen. He has brought a form for that.' },
  { art: 'school', head: 'It is very quiet behind you', text: 'Your teacher stands there. How long? Long enough. "I will not swap floppies in class", one hundred times, on the blackboard.' },
  { art: 'coat', head: 'Just one more thing', text: 'The Lieutenant was already out of the door. He only wonders how one gets such long chains without help. His wife loves this game, too.' },
  { art: 'dog', head: 'He has your scent', text: 'The best inspector in Vienna has four paws. He knows your keyboard, your hoodie and what you had for lunch. A sausage roll buys you five minutes.' },
  { art: 'lens', head: 'I am afraid I cannot do that', text: 'Your own computer has made a call. It read your lips while you were counting tiles. It would like you to take a stress pill and think things over.' },
];
// Another one every time within a shift, and where it starts is as good as random.
export const hunter = q => HUNTERS[(Math.floor(q.since / 1000) + q.visits) % HUNTERS.length];
