import profile from './profile.json';

export const siteConfig = {
  ...profile,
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
