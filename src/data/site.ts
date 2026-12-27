export const siteConfig = {
  name: 'Raihan Kabir',
  shortHandle: '~rkr',
  siteTitle: 'Raihan Kabir — CS Researcher, Lecturer & Builder',
  description:
    'Personal academic website, Distill-inspired technical blog, software projects, publications, events gallery, and ~rkr courseware portal.',
  url: 'https://raihan-k0bir.me',
  role: 'Lecturer in Computer Science & Mathematics · MSc Candidate in CS',
  affiliation: 'Department of Computer Science & Engineering',
  location: 'Dhaka, Bangladesh',
  avatar: '/images/avatar.svg',
  email: 'raihankabir20701004@gmail.com',
  github: 'https://github.com/shunnobir',
  scholar: 'https://scholar.google.com/',
  orcid: 'https://orcid.org/',
  linkedin: 'https://www.linkedin.com/',
  researchInterests: [
    'Algorithms & Graph Theory',
    'Machine Learning & Representation Learning',
    'Formal Methods & Discrete Mathematics',
    'Systems & Developer Tooling',
  ],
  bioParagraphs: [
    'I am a Computer Science graduate currently pursuing my MSc in Computer Science, while serving as a Lecturer in Computer Science and Mathematics. My work sits at the intersection of theoretical foundations, empirical research, and building dependable software.',
    'This site serves as a living index of everything I publish, teach, and build—including ongoing research manuscripts, interactive notes, open-source coding projects, event logs, and MIT OpenCourseWare-style course portals under /~rkr.',
  ],
  officeHours: {
    schedule: 'Sun & Tue, 2:00 PM – 4:00 PM (or by email appointment)',
    location: 'Academic Building, Faculty Room (update in src/data/site.ts)',
    note: 'Students seeking help with coursework, problem sets, or undergraduate thesis advising are welcome during drop-in hours.',
  },
  teachingPhilosophy:
    'Computer science and mathematics reinforce each other best when theory is paired with concrete implementation. Every course under ~rkr emphasizes clear proof writing, intuition-first visual explanations, and well-structured programming assignments.',
  education: [
    {
      degree: 'MSc in Computer Science',
      institution: 'Your University Name (Update in site.ts)',
      period: '2025 – Present',
      detail: 'Research focus: Spectral graph methods, algorithmic efficiency, and applied machine learning.',
    },
    {
      degree: 'BSc in Computer Science & Engineering',
      institution: 'Your University Name (Update in site.ts)',
      period: '2020 – 2024',
      detail: 'Undergraduate thesis on structured graph representations and optimization heuristics.',
    },
  ],
  appointments: [
    {
      role: 'Lecturer, Computer Science & Mathematics',
      institution: 'Your University Name (Update in site.ts)',
      period: '2024 – Present',
      detail: 'Teaching Design & Analysis of Algorithms, Discrete Mathematics, and Data Structures.',
    },
    {
      role: 'Graduate Researcher',
      institution: 'Computing & Mathematical Sciences Group',
      period: '2024 – Present',
      detail: 'Active research in algorithmic graph theory, ML robustness, and reproducible scientific tooling.',
    },
  ],
  skills: [
    { group: 'Languages', items: 'Python, C++, TypeScript, Java, SQL, LaTeX' },
    { group: 'Research & ML', items: 'PyTorch, NumPy, SciPy, NetworkX, Jupyter, BibTeX' },
    { group: 'Web & Systems', items: 'Astro, React, Node.js, Linux, Git, Docker, GitHub Actions' },
    { group: 'Mathematics', items: 'Discrete Math, Linear Algebra, Graph Theory, Probability, Optimization' },
  ],
  navItems: [
    { label: 'Research', href: '/research' },
    { label: 'Teaching', href: '/~rkr' },
    { label: 'Projects', href: '/projects' },
    { label: 'Blog', href: '/blog' },
    { label: 'Events', href: '/events' },
    { label: 'Milestones', href: '/milestones' },
    { label: 'CV', href: '/cv' },
  ],
};
