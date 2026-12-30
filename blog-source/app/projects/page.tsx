export const metadata = { title: 'Projects | Luwei (Luis) Lin' };

const projects = [
  {
    name: 'Amphiwise',
    description: 'Roleless scheduling for coaches and students.',
    href: 'https://amphiwise.com',
    external: true,
  },
  {
    name: 'Split Bills',
    description: 'Split shared expenses between people.',
    href: 'https://split-bills-luis.web.app',
    external: true,
  },
  {
    name: 'Resume Builder',
    description: 'A browser-based tool for building and exporting a PDF resume.',
    href: '/tools/resume-builder',
    external: false,
  },
];

export default function ProjectsPage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Projects</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-12">
          Building solutions and experimenting with new technologies.
        </p>

        <div className="space-y-6">
          {projects.map((project) => (
            <a
              key={project.name}
              href={project.href}
              {...(project.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="block p-6 border rounded-lg hover:border-blue-600 hover:shadow-md transition"
            >
              <h2 className="text-xl font-semibold mb-2">{project.name}</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-4">{project.description}</p>
              <span className="text-blue-600 font-medium">
                {project.external ? 'Visit site ↗' : 'Open →'}
              </span>
            </a>
          ))}
        </div>

        <p className="text-gray-500 dark:text-gray-400 mt-8">More projects coming soon.</p>
      </div>
    </div>
  );
}
