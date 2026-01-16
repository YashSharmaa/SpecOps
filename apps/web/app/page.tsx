import { currentUser } from '@clerk/nextjs';
import Link from 'next/link';

export default async function HomePage() {
  const user = await currentUser();

  return (
    <div className="flex min-h-screen flex-col">
      {/* Hero Section */}
      <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <main className="container mx-auto px-4 py-24 text-center">
        <h1 className="text-6xl font-bold tracking-tight text-gray-900 sm:text-7xl">
          SpecOrchestrator
          <span className="block text-indigo-600">Enterprise</span>
        </h1>
        <p className="mt-6 text-xl leading-8 text-gray-600 max-w-2xl mx-auto">
          AI-Driven Collaborative Specification Development Platform
        </p>
        <p className="mt-4 text-lg text-gray-500 max-w-3xl mx-auto">
          Revolutionize how your team creates, collaborates on, and maintains software
          specifications using Large Language Models and real-time collaboration.
        </p>
        <div className="mt-10 flex items-center justify-center gap-x-6">
          <Link
            href={user ? "/workspaces" : "/sign-up"}
            className="rounded-md bg-indigo-600 px-6 py-3 text-lg font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-all"
          >
            {user ? "Go to Dashboard" : "Get Started"}
          </Link>
          {!user && (
            <Link
              href="/sign-in"
              className="text-lg font-semibold leading-6 text-gray-900 hover:text-indigo-600 transition-colors"
            >
              Sign In <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>

        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-3 max-w-4xl mx-auto">
          <div className="rounded-lg bg-white p-6 shadow-md">
            <div className="text-3xl mb-3">🤖</div>
            <h3 className="text-lg font-semibold text-gray-900">AI-Powered</h3>
            <p className="mt-2 text-sm text-gray-600">
              Multi-agent AI system generates specifications automatically from conversations
            </p>
          </div>
          <div className="rounded-lg bg-white p-6 shadow-md">
            <div className="text-3xl mb-3">👥</div>
            <h3 className="text-lg font-semibold text-gray-900">Real-Time Collaboration</h3>
            <p className="mt-2 text-sm text-gray-600">
              Figma-style editing with CRDTs, presence, and version history
            </p>
          </div>
          <div className="rounded-lg bg-white p-6 shadow-md">
            <div className="text-3xl mb-3">🔗</div>
            <h3 className="text-lg font-semibold text-gray-900">Connected Workflows</h3>
            <p className="mt-2 text-sm text-gray-600">
              Seamless integration with GitHub, Jira, and your development tools
            </p>
          </div>
        </div>
      </main>
      </div>
    </div>
  );
}
