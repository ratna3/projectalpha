import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-4">
      <div className="max-w-4xl mx-auto text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
            Build something{' '}
            <span className="bg-gradient-to-r from-primary-500 to-primary-700 bg-clip-text text-transparent">
              Lovable
            </span>
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
            Create apps and websites by chatting with AI
          </p>
          <p className="text-lg text-muted-foreground italic">
            Because who cares about frontend, right? We'll generate it anyway! 🚀
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            to="/chat"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 bg-primary-600 text-white hover:bg-primary-700 h-12 px-8 py-3 text-lg"
          >
            Start Chatting
          </Link>
          <Link
            to="/editor"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 border border-input hover:bg-accent hover:text-accent-foreground h-12 px-8 py-3 text-lg"
          >
            Code Editor
          </Link>
          <Link
            to="/projects"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 border border-input hover:bg-accent hover:text-accent-foreground h-12 px-8 py-3 text-lg"
          >
            View Projects
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16">
          <FeatureCard
            icon="⚡"
            title="One-Click Generation"
            description="Complete full-stack applications generated instantly"
          />
          <FeatureCard
            icon="🤖"
            title="AI-Powered"
            description="Leverages generative AI for intelligent code generation"
          />
          <FeatureCard
            icon="🎨"
            title="Modern Stack"
            description="React 18, TypeScript, TailwindCSS, and more"
          />
        </div>
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="p-6 rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow">
      <div className="text-4xl mb-4">{icon}</div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
