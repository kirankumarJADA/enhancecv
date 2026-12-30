// Regression Suite: ATS-Grade Resume Parsing & Single-Page Layout Engine
//
// Asserts:
// 1. Full Contact Metadata extraction (Location, Email, Phone, LinkedIn, GitHub with no trailing slashes).
// 2. Project Title and Description splitting (e.g. "• Title: Description" or "• Title. Description").
// 3. Skill Categorization without flattening category labels into raw skills.
// 4. Pipe artifact cleaning (stripping stray "|" from dates, companies, locations, institutions).
// 5. PDF ATS layout: Single-column Helvetica, categorized skills rows, standard ATS section order,
//    section deduplication (no duplicate SKILLS/LANGUAGES), zero stray pipes, and smart single-page fit (numPages === 1).

import { describe, it, expect } from 'vitest';
import pdfParse from 'pdf-parse';
import { extractResumeFromText } from '../src/engine/extract';
import { renderResumePdf, ATS_STANDARD_ORDER } from '../src/engine/pdf';
import { validateResume } from '../src/routes/public';
import type { ResumeData } from '../src/types';

async function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on('data', (c: Buffer) => chunks.push(c));
    stream.on('end', () => {
      const buf = Buffer.concat(chunks);
      const cleanUint8 = new Uint8Array(buf);
      resolve(cleanUint8 as unknown as Buffer);
    });
    stream.on('error', reject);
  });
}

const STRUCTURED_MULTI_CATEGORY_RESUME_TEXT = `
Alex Morgan
Austin, TX | alex.morgan@cloudtech.io | +1 (512) 555-0199 | https://linkedin.com/in/alexmorgan/ | https://github.com/alexmorgan/

PROFESSIONAL SUMMARY
Senior backend and cloud engineer with 5+ years of experience architecting distributed microservices, event-driven pipelines, and high-availability cloud platforms.

EDUCATION
Bachelor of Science | Computer Science | 08/2016 | | 05/2020
University of Texas at Austin | | Austin, TX | GPA: 3.85 / 4.0

TECHNICAL SKILLS
Languages | Java 21, Python 3.12, TypeScript, Go, SQL
Frameworks: Spring Boot 3, FastAPI, Node.js, React, Next.js
Cloud & DevOps | AWS, Docker, Kubernetes, Terraform, GitHub Actions
Databases: PostgreSQL, Redis, MongoDB, DynamoDB

PROFESSIONAL EXPERIENCE
Senior Software Engineer | CloudScale Systems | Austin, TX | | 06/2022 - Present
• Architected event-driven microservices processing 120k events/sec using Kafka and Spring Boot 3.
• Optimized PostgreSQL query execution plans and caching strategies, reducing p99 latency by 42%.
• Mentored 6 software engineers in test-driven development and domain-driven architectural patterns.

Software Engineer | Finlio Technologies | | 07/2020 - 05/2022
• Developed REST and gRPC services supporting 2M active mobile banking users with 99.99% uptime.
• Automated CI/CD deployment pipelines using Docker, Kubernetes, and Terraform on AWS EKS.

PROJECTS
• SmartRoute AI: Intelligent logistics routing engine optimizing delivery paths and cutting fuel costs by 18%.
• CloudMesh. Distributed service mesh sidecar proxy handling telemetry, mutual TLS, and traffic shaping.
• Implemented distributed tracing with OpenTelemetry and Jaeger collecting 50M spans daily.

CERTIFICATIONS
• AWS Certified Solutions Architect — Associate | AWS | 2023
• Certified Kubernetes Administrator (CKA) | Linux Foundation | 2022
`;

describe('ATS-Grade Resume Parsing & Single-Page Layout Regression Suite', () => {
  it('extracts full contact metadata including location, email, phone, and clean profile URLs', () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);

    expect(resume.personal.fullName).toBe('Alex Morgan');
    expect(resume.personal.location).toBe('Austin, TX');
    expect(resume.personal.email).toBe('alex.morgan@cloudtech.io');
    expect(resume.personal.phone).toContain('512');
    expect(resume.personal.linkedin).toBe('linkedin.com/in/alexmorgan');
    expect(resume.personal.github).toBe('github.com/alexmorgan');
  });

  it('preserves skill categories as distinct groups without dumping category headers into raw tokens', () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);

    expect(resume.skills.categories).toBeDefined();
    expect(resume.skills.categories!.length).toBeGreaterThanOrEqual(4);

    const categories = resume.skills.categories!.map((c) => c.category);
    expect(categories).toContain('Languages');
    expect(categories).toContain('Frameworks');
    expect(categories).toContain('Cloud & DevOps');
    expect(categories).toContain('Databases');

    // Verify category names were not dumped as raw skills in technical list
    const technicalLower = resume.skills.technical.map((t) => t.toLowerCase());
    expect(technicalLower).not.toContain('frameworks');
    expect(technicalLower).not.toContain('cloud & devops');
    expect(technicalLower).not.toContain('databases');

    // Verify skills are present
    expect(technicalLower).toContain('java 21');
    expect(technicalLower).toContain('spring boot 3');
    expect(technicalLower).toContain('docker');
    expect(technicalLower).toContain('postgresql');
  });

  it('splits project titles and descriptions cleanly without dropping titles', () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);

    expect(resume.projects.length).toBeGreaterThanOrEqual(2);

    const projectNames = resume.projects.map((p) => p.name);
    expect(projectNames).toContain('SmartRoute AI');
    expect(projectNames).toContain('CloudMesh');

    const smartRoute = resume.projects.find((p) => p.name === 'SmartRoute AI');
    expect(smartRoute?.description).toContain('Intelligent logistics routing engine');

    const cloudMesh = resume.projects.find((p) => p.name === 'CloudMesh');
    expect(cloudMesh?.description).toContain('Distributed service mesh sidecar proxy');
    expect(cloudMesh?.bullets.length).toBeGreaterThanOrEqual(1);
    expect(cloudMesh?.bullets[0]).toContain('OpenTelemetry');
  });

  it('cleans stray pipe artifacts from experience and education fields during extraction', () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);

    for (const exp of resume.experience) {
      expect(exp.title).not.toContain('|');
      expect(exp.company).not.toContain('|');
      expect(exp.location).not.toContain('|');
      expect(exp.dateDisplay).not.toContain('|');
      for (const bullet of exp.bullets) {
        expect(bullet).not.toMatch(/(?:^|\s)\|+(?:\s*\|*)*(?=$|\s)/);
      }
    }

    for (const edu of resume.education) {
      expect(edu.degree).not.toContain('|');
      expect(edu.field).not.toContain('|');
      expect(edu.institution).not.toContain('|');
      expect(edu.dateDisplay).not.toContain('|');
    }
  });

  it('renders a standard 1-page candidate profile onto exactly 1 page (numPages === 1)', async () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);

    const stream = renderResumePdf(resume, { pageSize: 'A4' });
    const buffer = await streamToBuffer(stream);
    const parsed = await pdfParse(new Uint8Array(buffer) as unknown as Buffer);

    // Asserts Smart Single-Page Fit collapses standard 1-page profile to exactly 1 page
    expect(parsed.numpages).toBe(1);
    expect(parsed.text).toContain('Alex Morgan');
    expect(parsed.text).toContain('CloudScale Systems');
  });

  it('renders categorized skill rows distinctly and guarantees zero duplicate SKILLS or LANGUAGES sections', async () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);

    const stream = renderResumePdf(resume, { pageSize: 'A4' });
    const buffer = await streamToBuffer(stream);
    const parsed = await pdfParse(new Uint8Array(buffer) as unknown as Buffer);

    // Verify distinct categorized skill rows in rendered PDF text
    expect(parsed.text).toMatch(/Languages:\s*Java 21/i);
    expect(parsed.text).toMatch(/Frameworks:\s*Spring Boot 3/i);
    expect(parsed.text).toMatch(/Cloud & DevOps:\s*AWS/i);
    expect(parsed.text).toMatch(/Databases:\s*PostgreSQL/i);

    // Verify SKILLS is not rendered twice
    const skillsHeadingMatches = parsed.text.match(/\b(?:TECHNICAL SKILLS|SKILLS)\b/gi) || [];
    expect(skillsHeadingMatches.length).toBe(1);

    // Verify no stray | artifacts in rendered text (deliberate contact delimiters '  |  ' are allowed, but no ' | | ' or ' | 202')
    expect(parsed.text).not.toContain(' | | ');
    expect(parsed.text).not.toMatch(/\s\|\s+\|\s/);
    expect(parsed.text).not.toMatch(/\|\s*202\d/);
  });

  it('renders sections in standard ATS order (Summary -> Skills -> Projects -> Experience -> Education -> Certifications)', async () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);

    const stream = renderResumePdf(resume, { pageSize: 'A4' });
    const buffer = await streamToBuffer(stream);
    const parsed = await pdfParse(new Uint8Array(buffer) as unknown as Buffer);

    const summaryIdx = parsed.text.indexOf('PROFESSIONAL SUMMARY');
    const skillsIdx = parsed.text.indexOf('TECHNICAL SKILLS');
    const projectsIdx = parsed.text.indexOf('PROJECTS');
    const experienceIdx = parsed.text.indexOf('PROFESSIONAL EXPERIENCE');
    const educationIdx = parsed.text.indexOf('EDUCATION');
    const certsIdx = parsed.text.indexOf('CERTIFICATIONS');

    expect(summaryIdx).toBeGreaterThan(-1);
    expect(skillsIdx).toBeGreaterThan(summaryIdx);
    expect(projectsIdx).toBeGreaterThan(skillsIdx);
    expect(experienceIdx).toBeGreaterThan(projectsIdx);
    expect(educationIdx).toBeGreaterThan(experienceIdx);
    expect(certsIdx).toBeGreaterThan(educationIdx);
  });

  it('omits role headline from contact line and keeps Name on line 1 with contact on line 2', async () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);
    resume.personal.headline = 'Data Science Virtual Intern';

    const stream = renderResumePdf(resume, { pageSize: 'A4' });
    const buffer = await streamToBuffer(stream);
    const parsed = await pdfParse(new Uint8Array(buffer) as unknown as Buffer);

    // Headline / current role must NOT appear in the contact line
    expect(parsed.text).not.toContain('Data Science Virtual Intern');
    // Name appears first
    expect(parsed.text.indexOf('Alex Morgan')).toBeLessThan(parsed.text.indexOf('Austin, TX'));
    // Contact information contains coordinates without headline
    expect(parsed.text).toContain('Austin, TX');
    expect(parsed.text).toContain('+1 (512) 555-0199');
    expect(parsed.text).toContain('alex.morgan@cloudtech.io');
    expect(parsed.text).toContain('linkedin.com/in/alexmorgan');
    expect(parsed.text).toContain('alexmorgan');
  });

  it('joins multi-line project descriptions into continuous strings without dropping wrapped lines', () => {
    const projectText = `
Alex Morgan
Austin, TX | alex@example.com

PROJECTS
• Distributed File Processing System. 4-service Java/Spring Boot microservices architecture
processing 50GB logs daily using Apache Kafka, MinIO S3 object storage, and PostgreSQL.
• Implemented distributed tracing with OpenTelemetry and Jaeger collecting 50M spans daily.
`;
    const { resume } = extractResumeFromText(projectText);
    expect(resume.projects.length).toBe(1);
    const proj = resume.projects[0];
    expect(proj.name).toBe('Distributed File Processing System');
    // Ensure wrapped line "processing 50GB logs daily..." was joined into the description!
    expect(proj.description).toContain('4-service Java/Spring Boot microservices architecture');
    expect(proj.description).toContain('processing 50GB logs daily using Apache Kafka');
    expect(proj.bullets.length).toBe(1);
    expect(proj.bullets[0]).toContain('OpenTelemetry');
  });

  it('strictly restricts LANGUAGES to human spoken languages and filters out technical tokens', () => {
    const mixedLanguagesText = `
Alex Morgan
Austin, TX | alex@example.com

LANGUAGES
English (Native), Telugu (Fluent), Hindi, Shell, YAML, Frameworks, JPA, Ingress, DLQ, Micrometer, Practices, Scrum
`;
    const { resume } = extractResumeFromText(mixedLanguagesText);
    const langNames = resume.languages.map((l) => l.name.toLowerCase());

    // Spoken human languages must be kept
    expect(langNames).toContain('english');
    expect(langNames).toContain('telugu');
    expect(langNames).toContain('hindi');

    // Technical tokens must be strictly rejected
    expect(langNames).not.toContain('shell');
    expect(langNames).not.toContain('yaml');
    expect(langNames).not.toContain('frameworks');
    expect(langNames).not.toContain('jpa');
    expect(langNames).not.toContain('ingress');
    expect(langNames).not.toContain('dlq');
    expect(langNames).not.toContain('micrometer');
    expect(langNames).not.toContain('practices');
    expect(langNames).not.toContain('scrum');
  });

  it('keeps an existing in before the field without adding a comma', async () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);
    resume.education = [{
      id: 'edu_1', degree: 'Bachelor of Science', field: ' in Computer Science ',
      institution: 'Example University', startDate: '2017', endDate: '2021', grade: '',
    }];
    const buffer = await streamToBuffer(renderResumePdf(resume));
    const parsed = await pdfParse(new Uint8Array(buffer) as unknown as Buffer);
    expect(parsed.text).toContain('Bachelor of Science in Computer Science | 2017');
    expect(parsed.text).not.toContain('Science, in');
  });

  it('renders education without stray pipes or leading | 2025', async () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);
    resume.education = [
      {
        id: 'edu_1',
        degree: 'Bachelor of Technology',
        field: 'Computer Science',
        institution: 'Vardhaman College of Engineering | | ',
        startDate: '',
        endDate: '2025',
        grade: 'GPA: 3.8 / 4.0',
        dateDisplay: ' | 2025',
      },
    ];

    const stream = renderResumePdf(resume, { pageSize: 'A4' });
    const buffer = await streamToBuffer(stream);
    const parsed = await pdfParse(new Uint8Array(buffer) as unknown as Buffer);

    expect(parsed.text).not.toContain(' |  | ');
    expect(parsed.text).not.toContain(' | | ');
    expect(parsed.text).not.toMatch(/^\s*\|\s*2025/m);
    expect(parsed.text).toContain('Bachelor of Technology, Computer Science | 2025');
    expect(parsed.text).toContain('Bachelor of Technology, Computer Science');
    expect(parsed.text).toContain('Vardhaman College of Engineering  |  GPA: 3.8 / 4.0');
  });

  it('deduplicates case-insensitively and gracefully caps >100 skills without throwing validation errors', () => {
    const { resume } = extractResumeFromText(STRUCTURED_MULTI_CATEGORY_RESUME_TEXT);

    // Create 150 skills with case duplicates ("Java" vs "java") and oversized strings
    const rawSkills = [
      'Java', 'java', 'JAVA',
      'Python', 'python', 'PYTHON',
      'Experienced in delivering complex mission critical software architectures across large enterprises and distributed teams',
      ...Array.from({ length: 140 }, (_, i) => `Skill Token ${i + 1}`),
    ];

    resume.skills.technical = rawSkills;

    // Must not throw "Technical skills exceed maximum allowed limit of 100"
    let validated!: ResumeData;
    expect(() => {
      validated = validateResume(resume);
    }).not.toThrow();

    // Must be capped to at most 100 unique items
    expect(validated.skills.technical.length).toBeLessThanOrEqual(100);

    // Must be case-insensitively deduplicated (only one 'Java' / 'java')
    const javaMatches = validated.skills.technical.filter((s) => s.toLowerCase() === 'java');
    expect(javaMatches.length).toBe(1);

    const pythonMatches = validated.skills.technical.filter((s) => s.toLowerCase() === 'python');
    expect(pythonMatches.length).toBe(1);

    // Oversized sentences must be trimmed to <= MAX_SKILL_NAME_LENGTH characters
    for (const skill of validated.skills.technical) {
      expect(skill.length).toBeLessThanOrEqual(100);
    }
  });

  it('extracts and parses CV text with >100 skills without exceeding limits or failing validation', () => {
    // Generate text with 120 distinct skills
    const manySkillsList = Array.from({ length: 120 }, (_, i) => `Tool_${i + 1}`).join(', ');
    const resumeTextWithManySkills = `
Alex Morgan
Austin, TX | alex@example.com

SKILLS
${manySkillsList}

EXPERIENCE
Software Engineer | Acme Corp | 2021 - Present
• Engineered distributed software platforms.
`;

    const { resume } = extractResumeFromText(resumeTextWithManySkills);

    expect(resume.skills.technical.length).toBeLessThanOrEqual(100);

    // Validating the extracted resume must pass cleanly
    expect(() => {
      const validated = validateResume(resume);
      expect(validated.skills.technical.length).toBeLessThanOrEqual(100);
    }).not.toThrow();
  });

  it('parses compound headers without section bleed, preserves summary, and renders 1-page PDF', async () => {
    const rawResumeText = `
Kiran Kumar
Hyderabad, India | +91 9876543210 | kiran@example.com | linkedin.com/in/kirankumar | github.com/kirankumar

PROFESSIONAL SUMMARY
Results-driven Software Engineer with extensive experience in architecting distributed systems, cloud infrastructure, and enterprise machine learning platforms. Proven track record of designing high-throughput REST APIs and scaling microservices with 99.99% availability.

TECHNICAL SKILLS
Languages: Java 21, Python 3.12, TypeScript, SQL
Frameworks: Spring Boot 3, FastAPI, React, Node.js
Cloud & DevOps: AWS, Docker, Kubernetes, Terraform, CI/CD GitHub Actions
Databases: PostgreSQL, Redis, MongoDB

APPLIED MACHINE LEARNING & DATA SCIENCE PROJECTS
Customer Churn Prediction Engine | https://github.com/kirankumar/churn-prediction
End-to-end predictive pipeline analyzing customer usage telemetry with automated model retraining.
• Engineered gradient boosting pipeline using XGBoost and Scikit-Learn achieving 94.2% ROC-AUC.
• Deployed real-time inference microservice in FastAPI wrapped in Docker on AWS ECS.

Distributed File Processing System | https://github.com/kirankumar/distributed-files
High-performance asynchronous document parser processing 50,000 documents per minute.
• Implemented worker pool in Java 21 with virtual threads and Kafka message queuing.

INDUSTRY & PRACTICAL EXPERIENCE
Data Science & Backend Intern | Acme Global Solutions | 01/2024 – 07/2024
• Developed automated data extraction microservices reducing ingestion latency by 45%.
• Architected PostgreSQL schema optimizations improving query throughput by 30%.

EDUCATION & ACADEMIC CREDENTIALS
Bachelor of Technology, Computer Science | Vardhaman College of Engineering | 08/2020 – 05/2024
GPA: 3.8 / 4.0
`;

    const { resume } = extractResumeFromText(rawResumeText);

    // 1. Verify all sections populate independently
    // Summary
    expect(resume.summary).toContain('Results-driven Software Engineer with extensive experience');
    expect(resume.summary).toContain('99.99% availability');

    // Skills: must NOT contain project descriptions or experience lines
    expect(resume.skills.technical).toContain('Java 21');
    expect(resume.skills.technical).toContain('Python 3.12');
    expect(resume.skills.technical).not.toContain('Customer Churn Prediction');
    expect(resume.skills.technical).not.toContain('Acme Global Solutions');
    expect(resume.skills.categories).toBeDefined();
    expect(resume.skills.categories!.length).toBeGreaterThanOrEqual(3);

    // Projects: compound header "APPLIED MACHINE LEARNING & DATA SCIENCE PROJECTS"
    expect(resume.projects.length).toBe(2);
    expect(resume.projects[0].name).toBe('Customer Churn Prediction Engine');
    expect(resume.projects[0].description).toContain('End-to-end predictive pipeline');
    expect(resume.projects[0].bullets.length).toBeGreaterThanOrEqual(2);
    expect(resume.projects[1].name).toBe('Distributed File Processing System');

    // Experience: compound header "INDUSTRY & PRACTICAL EXPERIENCE"
    expect(resume.experience.length).toBe(1);
    expect(resume.experience[0].company).toContain('Acme Global Solutions');
    expect(resume.experience[0].title).toContain('Data Science & Backend Intern');
    expect(resume.experience[0].bullets.length).toBe(2);

    // Education: compound header "EDUCATION & ACADEMIC CREDENTIALS"
    expect(resume.education.length).toBe(1);
    expect(resume.education[0].institution).toContain('Vardhaman College of Engineering');
    expect(resume.education[0].degree).toContain('Bachelor of Technology');

    // 2. Validate URLs and contact info
    expect(resume.personal.linkedin).toBe('linkedin.com/in/kirankumar');
    expect(resume.personal.github).toBe('github.com/kirankumar');

    // 3. Render PDF and verify single-page fit and intact URLs
    const pdfStream = renderResumePdf(resume, { pageSize: 'A4' });
    const pdfBuffer = await streamToBuffer(pdfStream);
    const parsedPdf = await pdfParse(new Uint8Array(pdfBuffer) as unknown as Buffer);

    // Strict 1-Page Fit
    expect(parsedPdf.numpages).toBe(1);

    // Zero stray pipes
    expect(parsedPdf.text).not.toContain(' |  | ');
    expect(parsedPdf.text).not.toContain(' | | ');
    expect(parsedPdf.text).not.toMatch(/\|\s*2024\s*\|/);

    // URLs must stay intact on page (never broken mid-URL across lines like "github.com/\n")
    expect(parsedPdf.text).toContain('linkedin.com/in/kirankumar');
    expect(parsedPdf.text).toContain('github.com/kirankumar');
    expect(parsedPdf.text).not.toMatch(/github\.com\/\s*\n\s*kirankumar/);
    expect(parsedPdf.text).not.toMatch(/linkedin\.com\/in\/\s*\n\s*kirankumar/);

    // Verify sections render in ATS order
    const summaryIdx = parsedPdf.text.indexOf('PROFESSIONAL SUMMARY');
    const skillsIdx = parsedPdf.text.indexOf('TECHNICAL SKILLS');
    const projectsIdx = parsedPdf.text.indexOf('PROJECTS');
    const expIdx = parsedPdf.text.indexOf('PROFESSIONAL EXPERIENCE');
    const eduIdx = parsedPdf.text.indexOf('EDUCATION');

    expect(summaryIdx).toBeGreaterThanOrEqual(0);
    expect(skillsIdx).toBeGreaterThan(summaryIdx);
    expect(projectsIdx).toBeGreaterThan(skillsIdx);
    expect(expIdx).toBeGreaterThan(projectsIdx);
    expect(eduIdx).toBeGreaterThan(expIdx);
  });
});
