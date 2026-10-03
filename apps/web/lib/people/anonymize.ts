const FIRST_NAMES = [
  'Aarav',
  'Aditi',
  'Aisha',
  'Ajay',
  'Akash',
  'Amara',
  'Amita',
  'Anjali',
  'Ankit',
  'Ansh',
  'Arjun',
  'Aryan',
  'Avni',
  'Chitra',
  'Deepa',
  'Dev',
  'Dhruv',
  'Divya',
  'Farhan',
  'Geetika',
  'Hamid',
  'Hari',
  'Ishaan',
  'Isha',
  'Jaya',
  'Kavya',
  'Kiara',
  'Kiran',
  'Kunal',
  'Lata',
  'Leela',
  'Madhav',
  'Maya',
  'Meera',
  'Mihir',
  'Mohan',
  'Naina',
  'Nalini',
  'Neha',
  'Nikhil',
  'Nilufar',
  'Nitya',
  'Pankaj',
  'Parth',
  'Poonam',
  'Pooja',
  'Priya',
  'Rahul',
  'Rajesh',
  'Ramesh',
  'Rani',
  'Rashmi',
  'Ravi',
  'Reena',
  'Rekha',
  'Riya',
  'Rohit',
  'Ruhi',
  'Sahil',
  'Salma',
  'Sangeeta',
  'Sanjay',
  'Sara',
  'Seema',
  'Shaan',
  'Shruti',
  'Shubham',
  'Smita',
  'Sneha',
  'Sonia',
  'Suresh',
  'Swati',
  'Tanvi',
  'Tarun',
  'Tina',
  'Uma',
  'Usha',
  'Varun',
  'Vedant',
  'Vidya',
  'Vijay',
  'Vikram',
  'Vimal',
  'Vishal',
  'Yash',
  'Zara',
  'Zeba',
  'Zubin',
] as const;

function stableHash(seed: string): number {
  let h = 5381;
  for (let i = 0; i < seed.length; i++) {
    h = (((h << 5) + h) ^ seed.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Returns a stable anonymized display name for a profile.
 * The same profile ID always produces the same name — deterministic,
 * never exposes the real identity.
 *
 * Format: "Priya S."
 */
export function getAnonymousDisplayName(profileId: string): string {
  const nameIdx = stableHash(profileId) % FIRST_NAMES.length;
  const initialIdx = stableHash(profileId.split('').reverse().join('')) % 26;
  const initial = String.fromCharCode(65 + initialIdx);
  return `${FIRST_NAMES[nameIdx]} ${initial}.`;
}
