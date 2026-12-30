import sampleAudit from './sampleAudit.json';
// Realistic, explicitly fictional synthetic engineering CV fixture for Curevo AI.
// Used for the one-click "Try with a Sample CV" feature so first-time visitors
// can test-drive the live preview, 9-dimension ATS audit, and PDF export without uploading.
//
// Fictional identity: Aarav Sharma (Senior Cloud Solutions Architect)
// Uses standard IANA reserved domain (example.com) and UK drama phone range (07700 900xxx).

import type { ResumeData, ATSAnalysis } from '../types';

export const SAMPLE_CV: ResumeData = {
  personal: {
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+44 7700 900123',
    location: 'Manchester, UK',
    headline: 'Senior Cloud Solutions Architect',
    linkedin: 'linkedin.com/in/aaravsharma',
    github: 'github.com/aaravsharma',
    portfolio: 'https://aaravsharma.example.com',
    otherLinks: [],
  },
  summary:
    'Experienced cloud solutions architect with 6+ years of expertise designing resilient distributed systems, microservices, and Kubernetes platforms. Track record of cutting cloud compute expenditure by £420,000 annually while maintaining 99.999% production uptime.',
  experience: [
    {
      id: 'exp-1',
      company: 'CloudScale Technologies Ltd',
      title: 'Principal Cloud Architect',
      location: 'Manchester, UK',
      startDate: 'Jan 2022',
      endDate: 'Present',
      current: true,
      bullets: [
        'Architected multi-region Kubernetes clusters on AWS achieving 99.999% uptime for 2.4 million active users.',
        'Reduced annual cloud infrastructure expenditure by £420,000 through automated Spot instance orchestration.',
        'Mentored 12 platform engineers in Infrastructure as Code (Terraform) and GitOps deployment standards.',
        'Eliminated production deployment rollbacks by 75% by introducing automated canary release pipelines.',
      ],
    },
    {
      id: 'exp-2',
      company: 'Finlio Systems Ltd',
      title: 'Senior DevOps & Backend Engineer',
      location: 'Leeds, UK',
      startDate: 'Jun 2019',
      endDate: 'Dec 2021',
      current: false,
      bullets: [
        'Engineered high-throughput payment REST APIs in Java and Spring Boot processing over 150,000 daily transactions.',
        'Optimised PostgreSQL schema indexing and connection pooling, cutting p99 API query latency by 35%.',
        'Built automated CI/CD pipelines with Docker and Jenkins, accelerating release cycle frequency from bi-weekly to daily.',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'LedgerSync Observability Mesh',
      link: 'github.com/aaravsharma/ledgersync',
      description: 'Distributed tracing mesh providing real-time telemetry across heterogeneous microservices.',
      tech: ['Go', 'Kubernetes', 'Prometheus', 'Grafana', 'Kafka'],
      bullets: [
        'Processed over 60 million telemetry spans daily with sub-millisecond overhead using eBPF probes.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'University of Leeds',
      degree: 'BSc (Hons)',
      field: 'Computer Science',
      startDate: 'Sep 2015',
      endDate: 'Jun 2019',
      grade: 'First Class Honours (1st)',
    },
  ],
  skills: {
    technical: [
      'AWS',
      'Kubernetes',
      'Terraform',
      'Docker',
      'Java',
      'Spring Boot',
      'Go',
      'PostgreSQL',
      'Kafka',
      'Redis',
      'CI/CD',
      'Linux',
    ],
    soft: [
      'Technical Leadership',
      'Cross-functional Collaboration',
      'Architecture Governance',
      'Engineering Mentorship',
    ],
  },
  certifications: [
    {
      id: 'cert-1',
      name: 'AWS Certified Solutions Architect — Professional',
      issuer: 'Amazon Web Services',
      year: '2023',
    },
    {
      id: 'cert-2',
      name: 'Certified Kubernetes Administrator (CKA)',
      issuer: 'Cloud Native Computing Foundation',
      year: '2022',
    },
  ],
  languages: [
    { id: 'lang-1', name: 'English', proficiency: 'Native / Bilingual' },
    { id: 'lang-2', name: 'Hindi', proficiency: 'Professional Working' },
  ],
  achievements: [
    'Keynote speaker at Cloud Native London 2023 on resilient multi-cloud orchestration patterns.',
    'First place winner in enterprise fintech hackathon for automated ledger reconciliation tool.',
  ],
  customSections: [],
  sectionOrder: [
    'summary',
    'experience',
    'projects',
    'skills',
    'education',
    'certifications',
    'languages',
    'achievements',
  ],
  hiddenSections: [],
};

/**
 * Returns a deep copy of the synthetic sample CV so subsequent user edits
 * do not mutate the base fixture.
 */
export function getSampleCv(): ResumeData {
  return JSON.parse(JSON.stringify(SAMPLE_CV)) as ResumeData;
}

// Regenerate after changes to the scoring model or the sample CV.
export const SAMPLE_ATS_FALLBACK = sampleAudit as ATSAnalysis;
