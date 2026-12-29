import {
  BriefcaseBusiness,
  FilePenLine,
  ListChecks,
  MessagesSquare,
  ScanLine,
  PanelsTopLeft,
  Contact,
  Files,
} from 'lucide-react';

export const careerTools = [
  {
    name: 'CV builder',
    path: '/builder?mode=create',
    icon: FilePenLine,
    detail: 'Write a new CV with a live preview.',
  },
  {
    name: 'ATS checker',
    path: '/builder?mode=ats',
    icon: ScanLine,
    detail: 'Spot formatting issues and missing keywords.',
  },
  {
    name: 'CV tailor',
    path: '/builder?mode=improve',
    icon: Files,
    detail: 'Adapt your experience to a job description.',
  },
  {
    name: 'Interview coach',
    path: '/interview',
    icon: MessagesSquare,
    detail: 'Practice answers for your target role.',
  },
  {
    name: 'Job search',
    path: '/jobs',
    icon: BriefcaseBusiness,
    detail: 'Find openings by title and location.',
  },
  {
    name: 'Application planner',
    path: '/prepare-application',
    icon: ListChecks,
    detail: 'Prepare your materials for a specific role.',
  },
  {
    name: 'Job tracker',
    path: '/applications',
    icon: PanelsTopLeft,
    detail: 'Track applications from first contact to offer.',
  },
  {
    name: 'LinkedIn optimizer',
    path: '/linkedin',
    icon: Contact,
    detail: 'Refine your headline and profile summary.',
  },
];
