export type AuthorProfile = {
  id: string;
  name: string;
  education: string;
  description: string;
  imagePath: string;
  url: string;
};

export const AUTHORS: AuthorProfile[] = [
  {
    id: 'emily-carter',
    name: 'Emily Carter',
    education: 'M.S. Nutrition (United States)',
    description: 'Focuses on practical nutrition guidance, sustainable habits, and evidence-based diet education for everyday people.',
    imagePath: '/images/authors/emily-carter.jpg',
    url: 'https://bggreek.com/about#emily-carter',
  },
  {
    id: 'michael-reed',
    name: 'Michael Reed',
    education: 'B.S. Exercise Science (United States)',
    description: 'Writes about fitness programming, strength basics, mobility, and training consistency for long-term health.',
    imagePath: '/images/authors/michael-reed.jpg',
    url: 'https://bggreek.com/about#michael-reed',
  },
  {
    id: 'sophia-bennett',
    name: 'Sophia Bennett',
    education: 'M.P.H. Public Health (United States)',
    description: 'Covers wellness, preventive health, and lifestyle choices with a clear, reader-first approach.',
    imagePath: '/images/authors/sophia-bennett.jpg',
    url: 'https://bggreek.com/about#sophia-bennett',
  },
  {
    id: 'james-walker',
    name: 'James Walker',
    education: 'B.S. Food Science (United States)',
    description: 'Specializes in cooking technique, ingredient science, and making recipes repeatable for home kitchens.',
    imagePath: '/images/authors/james-walker.jpg',
    url: 'https://bggreek.com/about#james-walker',
  },
  {
    id: 'olivia-hayes',
    name: 'Olivia Hayes',
    education: 'D.P.T. Physical Therapy (United States)',
    description: 'Contributes rehabilitation-friendly fitness advice, mobility work, and injury-aware training suggestions.',
    imagePath: '/images/authors/olivia-hayes.jpg',
    url: 'https://bggreek.com/about#olivia-hayes',
  },
];

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
};

export const pickAuthorBySeed = (seed: string): AuthorProfile => {
  const idx = hashString(seed) % AUTHORS.length;
  return AUTHORS[idx];
};
