import type { LocalizedText } from '@/data';

export type TeamMember = {
  name: string;
  role: LocalizedText;
};

export const appConfig = {
  displayName: 'Campus Guide',
  version: '0.1.0-frontend',
  defaultLocale: 'fr' as const,
  teamEmail: '[team email]',
  projectLink: '[project link]',
  teamMembers: [
    {
      name: 'Barnat Marwen',
      role: { fr: 'Responsable projet & backend', en: 'Project lead & backend' },
    },
    {
      name: 'Riahi Rayen',
      role: { fr: 'Backend & sécurité', en: 'Backend & security' },
    },
    {
      name: 'Mohammed Yassine Mahdhi',
      role: { fr: 'Développement frontend', en: 'Frontend development' },
    },
    {
      name: 'Jabanouni Mohammed',
      role: { fr: 'Développement frontend', en: 'Frontend development' },
    },
    {
      name: 'Allani Hamda',
      role: { fr: 'Design', en: 'Design' },
    },
    {
      name: 'Belaanes Raed',
      role: { fr: 'Design', en: 'Design' },
    },
  ] satisfies TeamMember[],
  timetableSource: 'FSM EduPage',
  timetableSourceDate: '',
} as const;
