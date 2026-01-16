import Link from 'next/link';
import { Play, FileText, Users, Zap } from 'lucide-react';

export default function DemoPage() {
  return (
    <div className="py-24">
      <div className="container px-4">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-4">
            See SpecOrchestrator in Action
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Watch how AI-powered specification development transforms your workflow
          </p>
        </div>

        {/* Demo Video Placeholder */}
        <div className="max-w-5xl mx-auto mb-16">
          <div className="aspect-video bg-gradient-to-br from-indigo-100 to-blue-100 rounded-xl shadow-2xl flex items-center justify-center border-4 border-white">
            <div className="text-center">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Play className="h-10 w-10 text-indigo-600 ml-1" />
              </div>
              <p className="text-xl font-semibold text-gray-700">Demo Video Coming Soon</p>
              <p className="text-sm text-gray-600 mt-2">
                Sign up for early access to watch the full product demo
              </p>
            </div>
          </div>
        </div>

        {/* Key Features Demo */}
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Interactive Demo Walkthrough</h2>

          <div className="space-y-12">
            {/* Feature 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div>
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 mb-4">
                  <FileText className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold mb-4">AI Requirements Interview</h3>
                <p className="text-gray-600 mb-4">
                  Our AI assistant asks intelligent questions to gather complete requirements. No
                  more blank page syndrome - the AI guides you through the entire process.
                </p>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span>Analyzes uploaded documents automatically</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span>Identifies gaps and asks clarifying questions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span>Generates IEEE-compliant SRS documents</span>
                  </li>
                </ul>
              </div>
              <div className="bg-gray-100 rounded-lg p-8 aspect-video flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <FileText className="h-16 w-16 mx-auto mb-4" />
                  <p className="text-sm">Interactive Demo Screenshot</p>
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="order-2 lg:order-1 bg-gray-100 rounded-lg p-8 aspect-video flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <Zap className="h-16 w-16 mx-auto mb-4" />
                  <p className="text-sm">Multi-Agent System Demo</p>
                </div>
              </div>
              <div className="order-1 lg:order-2">
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 mb-4">
                  <Zap className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold mb-4">Multi-Agent Generation</h3>
                <p className="text-gray-600 mb-4">
                  10 specialized AI agents work in parallel to generate comprehensive specifications
                  for every team - architecture, engineering, QA, DevOps, and more.
                </p>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span>Generates 7+ documents in under 5 minutes</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span>Automatic Mermaid diagram generation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span>Maintains traceability across all documents</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div>
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 mb-4">
                  <Users className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold mb-4">Real-Time Collaboration</h3>
                <p className="text-gray-600 mb-4">
                  Edit specifications together in real-time. See teammates' cursors, changes appear
                  instantly, and conflicts are automatically resolved.
                </p>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span>Figma-style multiplayer editing</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span>Threaded comments with @mentions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span>Works offline, syncs when reconnected</span>
                  </li>
                </ul>
              </div>
              <div className="bg-gray-100 rounded-lg p-8 aspect-video flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <Users className="h-16 w-16 mx-auto mb-4" />
                  <p className="text-sm">Collaboration Demo</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-24 text-center">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-12 text-white max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-4">Ready to Try It Yourself?</h2>
            <p className="text-lg mb-8 opacity-90">
              Start creating better specifications today with our free plan
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link
                href="/sign-up"
                className="inline-block bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              >
                Start Free Trial
              </Link>
              <Link
                href="/contact"
                className="inline-block bg-indigo-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-indigo-800 transition-colors border border-white/20"
              >
                Schedule Demo
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
