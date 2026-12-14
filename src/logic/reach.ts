// How a reach (people in an audience) reads on screen. A null reach is an audience whose size the instance does not know yet.
export const peopleText = (n: number | null): string => (n === null ? 'Reach not known yet' : n + ' people');
export const aboutPeople = (n: number | null): string => (n === null ? 'an unknown number of people' : 'about ' + n + ' people');
