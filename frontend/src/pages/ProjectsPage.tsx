import { Link } from 'react-router-dom';

const sampleProjects = [
  {
    id: '1',
    name: 'Todo App',
    description: 'A simple todo application with user authentication',
    updatedAt: '2 hours ago',
    status: 'active',
  },
  {
    id: '2',
    name: 'E-commerce Store',
    description: 'Full-featured online store with cart and checkout',
    updatedAt: '1 day ago',
    status: 'active',
  },
  {
    id: '3',
    name: 'Blog Platform',
    description: 'Markdown-based blog with comments and tags',
    updatedAt: '3 days ago',
    status: 'archived',
  },
];

export default function ProjectsPage() {
  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Projects</h1>
          <p className="text-muted-foreground mt-2">
            Manage and view all your AI-generated projects
          </p>
        </div>
        <Link
          to="/editor"
          className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 bg-primary-600 text-white hover:bg-primary-700 h-10 px-4"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-4 h-4 mr-2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          New Project
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sampleProjects.map(project => (
          <div
            key={project.id}
            className="p-6 rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-semibold">{project.name}</h3>
              <span
                className={`text-xs px-2 py-1 rounded-full ${
                  project.status === 'active'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                    : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                {project.status}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-4">{project.description}</p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Updated {project.updatedAt}</span>
              <Link
                to={`/editor/${project.id}`}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                Open →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
