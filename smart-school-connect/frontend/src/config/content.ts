// Curated, age-appropriate learning content (not school records).
export interface Fact { category: string; text: string }
export const facts: Fact[] = [
  { category: 'Science', text: 'Water is the only common substance that expands when it freezes, which is why ice floats.' },
  { category: 'Science', text: 'Lightning is about five times hotter than the surface of the Sun.' },
  { category: 'Space', text: 'A day on Venus is longer than a year on Venus.' },
  { category: 'Space', text: 'Light from the Sun takes about eight minutes to reach Earth.' },
  { category: 'Technology', text: 'The first computer bug was a real moth found inside a computer in 1947.' },
  { category: 'Technology', text: 'The first website ever made is still readable online today.' },
  { category: 'Nature', text: 'Octopuses have three hearts and blue blood.' },
  { category: 'Nature', text: 'Bamboo can grow almost a metre in a single day.' },
  { category: 'History', text: 'The pyramids of Giza were already ancient when Cleopatra was alive.' },
  { category: 'History', text: 'Ancient Romans used a type of concrete that can still be found standing today.' },
  { category: 'Mathematics', text: 'Zero was invented independently in several different cultures.' },
  { category: 'Mathematics', text: 'A pattern called the Fibonacci sequence appears in sunflower seeds and pinecones.' },
  { category: 'Human body', text: 'Your body has about 206 bones, but babies are born with around 300.' },
  { category: 'Human body', text: 'Your heart beats around 100,000 times every day.' },
  { category: 'Inventions', text: 'The first pair of eyeglasses was invented in Italy in the late 1200s.' },
  { category: 'Inventions', text: 'Velcro was inspired by burrs that stuck to a dog\'s fur.' },
];

export const quotes: string[] = [
  'Small steps every day add up to big journeys.',
  'Mistakes are proof that you are trying.',
  'You do not have to be perfect to be proud.',
  'Curiosity is the engine of learning.',
  'Today is a good day to learn something new.',
  'Focus on progress, not perfection.',
  'Every expert was once a beginner.',
  'Be kind to yourself while you grow.',
  'Hard things become easier when you practise them.',
  'Asking questions is a sign of a strong mind.',
];

export interface Trend { category: string; title: string; text: string }
export const trends: Trend[] = [
  { category: 'Space exploration', title: 'Telescopes that look back in time', text: 'Space telescopes collect ancient light, letting scientists study galaxies as they were billions of years ago.' },
  { category: 'Space exploration', title: 'Robots on other worlds', text: 'Rovers explore planets and moons so humans can learn about them before travelling there.' },
  { category: 'Artificial intelligence', title: 'AI as a study helper', text: 'AI tools can explain ideas in different ways, but it is always smart to double check important facts.' },
  { category: 'Artificial intelligence', title: 'Computers that recognise pictures', text: 'Image recognition helps doctors, farmers and scientists spot patterns faster.' },
  { category: 'Environmental innovation', title: 'Clean energy keeps growing', text: 'Solar panels and wind turbines are getting cheaper and more efficient every year.' },
  { category: 'Environmental innovation', title: 'Plastic-eating microbes', text: 'Researchers study tiny organisms that can break down certain plastics.' },
  { category: 'Technology', title: 'Wearable gadgets', text: 'Smart watches can track steps and sleep to help people understand their daily habits.' },
  { category: 'Technology', title: 'Electric transport', text: 'Electric buses and bikes are helping cities reduce pollution.' },
  { category: 'Science discoveries', title: 'Gene detectives', text: 'Scientists read DNA to learn how living things are related.' },
  { category: 'Science discoveries', title: 'New materials', text: 'Engineers design materials that are lighter than plastic yet stronger than steel.' },
  { category: 'Inventions', title: 'Printing in 3D', text: '3D printers build objects layer by layer, from toys to bridge parts.' },
  { category: 'Digital skills', title: 'Typing and searching smartly', text: 'Good searchers use specific keywords and compare more than one source.' },
  { category: 'Digital skills', title: 'Staying safe online', text: 'Strong passwords and thinking before you click keep your accounts safe.' },
  { category: 'Creativity and learning', title: 'Learning by making', text: 'Building projects helps ideas stick because you use them, not just read them.' },
  { category: 'Creativity and learning', title: 'Sketchnoting', text: 'Drawing quick pictures next to notes can make facts easier to remember.' },
  { category: 'Creativity and learning', title: 'Spaced practice', text: 'Short study sessions spread over several days beat one long cram.' },
];
export const trendCategories = Array.from(new Set(trends.map((t) => t.category)));

export interface Question { q: string; options: string[]; answer: number; hint?: string }
export const quizBanks: Record<string, { title: string; items: Question[] }> = {
  science: { title: 'Science Quiz', items: [
    { q: 'What gas do plants take in for photosynthesis?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Helium'], answer: 1 },
    { q: 'Which planet is known as the Red Planet?', options: ['Venus', 'Jupiter', 'Mars', 'Mercury'], answer: 2 },
    { q: 'What is H2O more commonly called?', options: ['Salt', 'Water', 'Air', 'Sugar'], answer: 1 },
    { q: 'Which part of the body pumps blood?', options: ['Lungs', 'Brain', 'Heart', 'Stomach'], answer: 2 },
    { q: 'What force pulls objects toward Earth?', options: ['Magnetism', 'Friction', 'Gravity', 'Wind'], answer: 2 },
  ] },
  vocabulary: { title: 'Vocabulary Challenge', items: [
    { q: 'What does "gigantic" mean?', options: ['Tiny', 'Very large', 'Quiet', 'Fast'], answer: 1 },
    { q: 'Which word is a synonym of "happy"?', options: ['Joyful', 'Gloomy', 'Angry', 'Sleepy'], answer: 0 },
    { q: 'What is the opposite of "ancient"?', options: ['Old', 'Modern', 'Broken', 'Heavy'], answer: 1 },
    { q: 'What does "curious" mean?', options: ['Wanting to know more', 'Feeling sleepy', 'Very cold', 'Easily scared'], answer: 0 },
    { q: 'Choose the correctly spelled word.', options: ['Recieve', 'Receive', 'Receeve', 'Raceive'], answer: 1 },
  ] },
  general: { title: 'General Knowledge', items: [
    { q: 'How many continents are there?', options: ['5', '6', '7', '8'], answer: 2 },
    { q: 'Which is the largest ocean?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answer: 3 },
    { q: 'How many days are in a leap year?', options: ['364', '365', '366', '367'], answer: 2 },
    { q: 'Which animal is the largest on land?', options: ['Elephant', 'Giraffe', 'Hippo', 'Rhino'], answer: 0 },
    { q: 'What do bees make?', options: ['Silk', 'Honey', 'Milk', 'Paper'], answer: 1 },
  ] },
  numbers: { title: 'Number Puzzles', items: [
    { q: 'What is 7 x 8?', options: ['54', '56', '58', '64'], answer: 1 },
    { q: 'What is half of 90?', options: ['40', '45', '50', '55'], answer: 1 },
    { q: 'What is 15 + 27?', options: ['41', '42', '43', '52'], answer: 1 },
    { q: 'Which number is a prime number?', options: ['9', '15', '17', '21'], answer: 2 },
    { q: 'What is 100 minus 37?', options: ['63', '73', '67', '57'], answer: 0 },
  ] },
  patterns: { title: 'Pattern Recognition', items: [
    { q: '2, 4, 8, 16, ... what comes next?', options: ['18', '24', '32', '30'], answer: 2 },
    { q: '5, 10, 15, 20, ... what comes next?', options: ['22', '25', '30', '35'], answer: 1 },
    { q: '1, 1, 2, 3, 5, ... what comes next?', options: ['6', '7', '8', '9'], answer: 2 },
    { q: 'A, C, E, G, ... what comes next?', options: ['H', 'I', 'J', 'K'], answer: 1 },
    { q: '100, 90, 80, 70, ... what comes next?', options: ['50', '60', '65', '75'], answer: 1 },
  ] },
};

export const words: { word: string; hint: string }[] = [
  { word: 'PLANET', hint: 'Earth is one' }, { word: 'GARDEN', hint: 'Where flowers grow' },
  { word: 'ROCKET', hint: 'Travels to space' }, { word: 'LIBRARY', hint: 'A building full of books' },
  { word: 'DOLPHIN', hint: 'Clever sea mammal' }, { word: 'VOLCANO', hint: 'A mountain that erupts' },
  { word: 'MAGNET', hint: 'Attracts iron' }, { word: 'BRIDGE', hint: 'Crosses a river' },
];

export const writingPrompts = [
  'Describe a day in the life of a robot who loves gardening.',
  'You find a door in your school that was never there before. What is behind it?',
  'Write a letter to your future self ten years from now.',
  'Invent a new animal and describe how it survives.',
  'What would you do if you could talk to plants?',
  'Write a short story that begins: "The map was drawn in silver ink."',
];

export const dailyGoals = ['Finish one task you have been avoiding', 'Study for 25 focused minutes', 'Ask one good question today', 'Review yesterday\'s notes for 10 minutes', 'Help a classmate understand something'];
export const miniChallenges = ['Name three things you learned this week', 'Explain one idea to someone in 30 seconds', 'Write a 5-word summary of your last lesson', 'Do a 2-minute stretch before studying'];
export const calmTips = ['Roll your shoulders back three times.', 'Look at something far away for twenty seconds.', 'Take a sip of water.', 'Unclench your jaw and relax your hands.'];

/** Deterministic pick so everyone sees the same "daily" item on a given date. */
export function dailyPick<T>(list: T[], offset = 0): T {
  const d = new Date();
  const seed = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate() + offset;
  return list[seed % list.length];
}
export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
