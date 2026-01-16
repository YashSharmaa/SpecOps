import Link from 'next/link';
import { FileText, Zap, Users, Settings } from 'lucide-react';

export default function DocsPage() {
  const sections = [
    {
      title: 'Getting Started',
      icon: <Zap className="h-6 w-6" />,
      links: [
        { title: 'Quick Start Guide', href: '#quick-start' },
        { title: 'Create Your First Workspace', href: '#first-workspace' },
        { title: 'Invite Team Members', href: '#invite-team' },
        { title: 'Generate Specifications', href: '#generate-specs' },
      ],
    },
    {
      title: 'AI Features',
      icon: <FileText className="h-6 w-6" />,
      links: [
        { title: 'Requirements Elicitation', href: '#requirements' },
        { title: 'Multi-Agent Generation', href: '#multi-agent' },
        { title: 'Configure AI Models', href: '#ai-config' },
        { title: 'Custom Prompts', href: '#prompts' },
      ],
    },
    {
      title: 'Collaboration',
      icon: <Users className="h-6 w-6" />,
      links: [
        { title: 'Real-Time Editing', href: '#real-time' },
        { title: 'Comments & Mentions', href: '#comments' },
        { title: 'Version History', href: '#versions' },
        { title: 'Role-Based Access', href: '#rbac' },
      ],
    },
    {
      title: 'Integrations',
      icon: <Settings className="h-6 w-6" />,
      links: [
        { title: 'GitHub Integration', href: '#github' },
        { title: 'Jira Integration', href: '#jira' },
        { title: 'Export Options', href: '#export' },
        { title: 'API Reference', href: '#api' },
      ],
    },
  ];

  return (
    <div className="py-24">
      <div className="container px-4">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-4">
            Documentation
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Everything you need to know about using SpecOrchestrator Enterprise
          </p>
        </div>

        {/* Quick Links Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {sections.map((section, index) => (
            <div key={index} className="bg-white border rounded-lg p-6 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 mb-4">
                {section.icon}
              </div>
              <h3 className="text-lg font-semibold mb-4">{section.title}</h3>
              <ul className="space-y-2">
                {section.links.map((link, idx) => (
                  <li key={idx}>
                    <a
                      href={link.href}
                      className="text-sm text-gray-600 hover:text-primary transition-colors"
                    >
                      {link.title} →
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Main Content */}
        <div className="prose prose-lg max-w-4xl mx-auto">
          <h2 id="quick-start">Quick Start Guide</h2>
          <p>
            Get started with SpecOrchestrator in minutes. Follow these steps to create your first
            specification document.
          </p>

          <h3>1. Sign Up and Create Organization</h3>
          <p>
            After signing up, you'll be guided through creating your organization. Choose a name
            and URL slug that represents your company.
          </p>

          <h3>2. Create Your First Workspace</h3>
          <p>
            Workspaces organize your specification documents by project. Create a workspace for
            each project or product you're building.
          </p>

          <h3>3. Start Requirements Chat</h3>
          <p>
            Our AI Requirements Assistant will ask you targeted questions about your project to
            gather comprehensive requirements. Answer naturally - the AI will structure everything
            into a formal specification.
          </p>

          <h3>4. Generate Specifications</h3>
          <p>
            Once you have a master specification, trigger the multi-agent system to automatically
            generate architecture docs, engineering plans, test plans, and more.
          </p>

          <h2 id="real-time">Real-Time Collaboration</h2>
          <p>
            SpecOrchestrator uses CRDT technology (like Figma) for conflict-free collaborative
            editing. Multiple team members can edit the same document simultaneously without any
            conflicts or overwrites.
          </p>

          <h3>Key Features:</h3>
          <ul>
            <li>See who's online in the top-right corner</li>
            <li>Watch changes appear in real-time as teammates type</li>
            <li>Edit offline - changes sync when you reconnect</li>
            <li>Complete version history with restore capability</li>
          </ul>

          <h2 id="github">GitHub Integration</h2>
          <p>
            Push your specification documents directly to your GitHub repository. Perfect for
            keeping specs alongside your code.
          </p>

          <h3>Setup:</h3>
          <ol>
            <li>Generate a GitHub Personal Access Token with <code>repo</code> scope</li>
            <li>Go to Workspace Settings → Integrations</li>
            <li>Connect your repository and branch</li>
            <li>Click "Push Documents" to sync</li>
          </ol>

          <h2 id="ai-config">AI Model Configuration</h2>
          <p>
            Enterprise customers can configure which AI models to use for each agent type. Go to
            Admin Panel to customize:
          </p>

          <ul>
            <li>Choose between OpenAI, Anthropic, Azure OpenAI, or custom endpoints</li>
            <li>Set temperature and token limits per agent</li>
            <li>Track usage and costs</li>
            <li>Create custom prompts</li>
          </ul>

          <h2 id="support">Need Help?</h2>
          <p>
            Contact our support team at{' '}
            <a href="mailto:support@specorchestrator.com">support@specorchestrator.com</a> or join
            our community Discord server.
          </p>
        </div>

        {/* CTA */}
        <div className="mt-16 text-center">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-12 text-white">
            <h2 className="text-3xl font-bold mb-4">Ready to start?</h2>
            <p className="text-lg mb-8 opacity-90">
              Create your first workspace and experience AI-powered specification development
            </p>
            <Link
              href="/sign-up"
              className="inline-block bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
