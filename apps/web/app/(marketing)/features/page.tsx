import Link from 'next/link';
import {
  Zap,
  Users,
  FileText,
  GitBranch,
  Shield,
  Sparkles,
  MessageSquare,
  Clock,
  Globe,
  Code,
  Lock,
  TrendingUp,
} from 'lucide-react';

export default function FeaturesPage() {
  const features = [
    {
      icon: <Zap className="h-6 w-6" />,
      title: 'AI-Powered Requirements',
      description:
        'Interactive AI interviews gather comprehensive requirements 60-70% faster than traditional methods.',
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: 'Real-Time Collaboration',
      description:
        'Figma-style editing with CRDT technology. See teammates typing, no conflicts ever.',
    },
    {
      icon: <FileText className="h-6 w-6" />,
      title: 'Multi-Agent Generation',
      description:
        '10 specialized AI agents automatically generate architecture, engineering, QA, and other specs.',
    },
    {
      icon: <GitBranch className="h-6 w-6" />,
      title: 'Smart Traceability',
      description:
        'AI automatically links requirements to architecture, tasks, and tests. Updates propagate intelligently.',
    },
    {
      icon: <Shield className="h-6 w-6" />,
      title: 'Enterprise Security',
      description:
        'Row-level security, RBAC, audit logs, SSO integration, and SOC 2 compliance.',
    },
    {
      icon: <Sparkles className="h-6 w-6" />,
      title: 'Quality Assurance',
      description:
        'AI validates specs against ISO 29148 standards, identifying gaps and inconsistencies.',
    },
    {
      icon: <MessageSquare className="h-6 w-6" />,
      title: 'Threaded Comments',
      description:
        'Discuss specs inline with @mentions, resolved threads, and AI-powered change detection.',
    },
    {
      icon: <Clock className="h-6 w-6" />,
      title: 'Version Control',
      description:
        'Complete version history with diffs, labeled versions, and one-click restore.',
    },
    {
      icon: <Globe className="h-6 w-6" />,
      title: 'GitHub Integration',
      description:
        'Sync specs to your repository automatically. Generate AGENTS.md for AI coding tools.',
    },
    {
      icon: <Code className="h-6 w-6" />,
      title: 'Developer-Friendly',
      description:
        'Export to PDF, Word, Markdown, CSV. Jira integration for task management.',
    },
    {
      icon: <Lock className="h-6 w-6" />,
      title: 'Flexible AI Models',
      description:
        'Choose between OpenAI, Anthropic, Azure, or bring your own model. Configure per agent.',
    },
    {
      icon: <TrendingUp className="h-6 w-6" />,
      title: 'Usage Analytics',
      description:
        'Track AI generations, costs, and team activity. Optimize your workflow with insights.',
    },
  ];

  return (
    <div className="py-24">
      <div className="container px-4">
        {/* Header */}
        <div className="text-center mb-20">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-4">
            Everything You Need for
            <span className="block text-indigo-600 mt-2">
              Specification-Driven Development
            </span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            SpecOrchestrator brings together AI, real-time collaboration, and enterprise
            features to transform how teams create specifications.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-24">
          {features.map((feature, index) => (
            <div
              key={index}
              className="bg-white p-6 rounded-lg border hover:shadow-lg transition-shadow"
            >
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 mb-4">
                {feature.icon}
              </div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-gray-600 text-sm">{feature.description}</p>
            </div>
          ))}
        </div>

        {/* How It Works */}
        <div className="mb-24">
          <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>

          <div className="max-w-4xl mx-auto space-y-8">
            {[
              {
                step: '1',
                title: 'Chat with AI',
                description:
                  'Start a conversation with our Requirements Assistant. Upload existing docs or start from scratch.',
              },
              {
                step: '2',
                title: 'Generate Master Spec',
                description:
                  'AI creates a comprehensive Software Requirements Specification based on your conversation.',
              },
              {
                step: '3',
                title: 'Multi-Agent Generation',
                description:
                  'Specialized agents generate architecture, engineering plans, test plans, and more automatically.',
              },
              {
                step: '4',
                title: 'Collaborate & Refine',
                description:
                  'Your team edits specs in real-time. AI maintains consistency across all documents.',
              },
              {
                step: '5',
                title: 'Export & Build',
                description:
                  'Push specs to GitHub, export tasks to Jira, and let AI coding assistants implement.',
              },
            ].map((step) => (
              <div key={step.step} className="flex gap-6">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xl font-bold">
                    {step.step}
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                  <p className="text-gray-600">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-12 text-white">
            <h2 className="text-3xl font-bold mb-4">
              Ready to Transform Your Workflow?
            </h2>
            <p className="text-lg mb-8 opacity-90">
              Start creating better specifications in minutes, not days.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link
                href="/sign-up"
                className="inline-block bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              >
                Get Started Free
              </Link>
              <a
                href="/pricing"
                className="inline-block bg-indigo-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-indigo-800 transition-colors border border-white/20"
              >
                View Pricing
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
