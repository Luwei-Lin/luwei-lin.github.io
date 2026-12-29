import ResumePreviewButton from '@/components/ResumePreviewButton';

export default function AboutPage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <div className="max-w-3xl mx-auto">

        {/* Hero */}
        <h1 className="text-4xl font-bold mb-2">Luwei (Luis) Lin</h1>
        <p className="text-lg text-gray-500 dark:text-gray-400 mb-6">
          Software Developer II · Avanti Software
        </p>

        {/* Download Button */}
        <ResumePreviewButton />

        {/* Bio */}
        <div className="prose prose-lg dark:prose-invert max-w-none mb-12">
          <p>
            Backend-focused software engineer with 2+ years building production payroll and
            reporting systems. At Avanti Software I own the migration of payroll reports to a new
            Java engine, verify new reports against the legacy engine, and work across ETL
            pipelines, APIs and React for workflows where correctness matters.
          </p>
          <p>
            I work with Java, Spring Boot, React and TypeScript, backed by PostgreSQL, AWS,
            Kubernetes and Docker. I focus on reliable APIs, data pipelines, SQL performance
            and multi-tenant security.
          </p>
          <p>
            I also bring strong systems and networking fundamentals from my experience at Arista Networks,
            where I worked on routing infrastructure in C++. That background helps me reason about
            performance and failure modes beyond typical web development. I also hold a CCIE
            (Enterprise Infrastructure), which helps when debugging distributed issues.
          </p>
          <p>
            I use Claude Code in my regular workflow for implementation and investigation, and I
            own the plan and the verification: reviewing the whole change, testing the real path,
            and checking results against the legacy system. I treat AI as a force multiplier, not a crutch.
          </p>
        </div>

        {/* Highlight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">

          {/* Card 1: Current Role */}
          <div className="bg-gray-100 dark:bg-gray-800 p-6 rounded-lg">
            <h2 className="text-lg font-bold mb-3">Current Role</h2>
            <p className="font-semibold text-sm mb-1">Avanti HCM Software</p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Software Developer II<br />
              May 2024 – Present · Remote, Edmonton, AB<br />
              Co-op intern → Developer I → Developer II (May 2026)
            </p>
            <div className="flex flex-wrap gap-1">
              {['Java', 'Spring Boot', 'React', 'TypeScript', 'PostgreSQL', 'AWS', 'Kubernetes'].map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-0.5 rounded"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Card 2: AI-Augmented Workflow */}
          <div className="bg-gray-100 dark:bg-gray-800 p-6 rounded-lg">
            <h2 className="text-lg font-bold mb-3">AI-Augmented Workflow</h2>
            <ul className="text-sm space-y-1 text-gray-700 dark:text-gray-300 mb-3">
              <li>Writing PR summaries &amp; descriptions</li>
              <li>Task clarification &amp; ticket breakdown</li>
              <li>Whole-branch review of AI-built changes</li>
              <li>Agentic coding workflows &amp; skills</li>
            </ul>
            <div className="flex flex-wrap gap-1">
              {['Claude Code', 'Java', 'TypeScript', 'React', 'PostgreSQL', 'Git', 'Docker'].map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 px-2 py-0.5 rounded"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Card 3: Background */}
          <div className="bg-gray-100 dark:bg-gray-800 p-6 rounded-lg">
            <h2 className="text-lg font-bold mb-3">Background</h2>
            <ul className="text-sm space-y-2 text-gray-700 dark:text-gray-300">
              <li>
                <span className="font-medium">University of Illinois Urbana-Champaign</span><br />
                MCS, 2026 – 2029 expected
              </li>
              <li>
                <span className="font-medium">University of Alberta</span><br />
                B.Sc. Computing Science, Statistics Minor, with Distinction
              </li>
              <li>
                <span className="font-medium">Cisco Certified:</span> CCIE (Enterprise Infrastructure) · CCNP · CCNA
              </li>
              <li>
                <span className="font-medium">Google</span> Data Analytics Professional
              </li>
              <li className="text-gray-500 dark:text-gray-400 text-xs">
                Also: Arista Networks · U of A Civil Engineering · U of A Research
              </li>
            </ul>
          </div>

        </div>

        {/* Social Links */}
        <div className="flex flex-wrap gap-6 text-sm">
          <a
            href="https://github.com/Luwei-Lin"
            className="text-blue-600 hover:text-blue-700 font-medium"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            href="https://www.linkedin.com/in/luwei-lin"
            className="text-blue-600 hover:text-blue-700 font-medium"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
          <a
            href="mailto:linluwei1996@gmail.com"
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            linluwei1996@gmail.com
          </a>
        </div>

      </div>
    </div>
  );
}
