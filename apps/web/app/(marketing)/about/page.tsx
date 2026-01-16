import Link from 'next/link';

export default function AboutPage() {
  return (
    <div className="py-24">
      <div className="container px-4">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-4">
            About SpecOrchestrator
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            We're building the future of specification-driven software development
          </p>
        </div>

        {/* Main Content */}
        <div className="prose prose-lg max-w-4xl mx-auto">
          <h2>Our Mission</h2>
          <p>
            SpecOrchestrator Enterprise was founded on a simple belief: great software starts with
            great specifications. As Large Language Models revolutionize how we work, we saw an
            opportunity to transform the most critical phase of software development - the planning
            and specification phase.
          </p>

          <h2>The Problem We Solve</h2>
          <p>
            Traditional specification development is slow, error-prone, and siloed. Requirements
            documents get out of sync with architecture docs. Engineering plans don't match QA
            test plans. Updates in one document don't propagate to related documents. Teams waste
            countless hours reconciling inconsistencies and hunting down the latest version of a
            spec.
          </p>

          <h2>Our Solution</h2>
          <p>
            SpecOrchestrator combines three breakthrough technologies:
          </p>

          <ul>
            <li>
              <strong>AI Multi-Agent Systems:</strong> Specialized AI agents automatically generate
              comprehensive specifications from conversations, ensuring completeness and consistency
            </li>
            <li>
              <strong>Real-Time Collaboration:</strong> CRDT technology enables Figma-style
              simultaneous editing without conflicts
            </li>
            <li>
              <strong>Intelligent Traceability:</strong> AI automatically links requirements to
              architecture, tasks, and tests, keeping everything synchronized
            </li>
          </ul>

          <h2>Built on Research</h2>
          <p>
            Our platform is grounded in cutting-edge academic research showing that LLMs can draft
            specifications 60-70% faster than humans while maintaining quality (IEEE studies, 2024).
            We've implemented these findings into a production-ready enterprise platform.
          </p>

          <h2>Who We Serve</h2>
          <p>
            SpecOrchestrator is designed for enterprise software teams including:
          </p>

          <ul>
            <li>Product Managers defining requirements</li>
            <li>Software Architects designing systems</li>
            <li>Engineering Leads planning implementation</li>
            <li>QA Teams creating test strategies</li>
            <li>DevOps Engineers specifying infrastructure</li>
            <li>Executives needing project visibility</li>
          </ul>

          <h2>Technology Stack</h2>
          <p>
            Built with modern, enterprise-grade technologies: Next.js 15, React 19, Supabase,
            Clerk, Y.js CRDTs, OpenAI GPT-4, and deployed globally on Vercel and Fly.io.
          </p>

          <h2>Security & Compliance</h2>
          <p>
            We take security seriously. All data is encrypted in transit and at rest. We implement
            row-level security, comprehensive audit logs, and RBAC. SOC 2 Type II certification in
            progress.
          </p>

          <h2>Join Us</h2>
          <p>
            Whether you're a startup or Fortune 500 company, SpecOrchestrator helps you build
            better software by starting with better specifications.
          </p>
        </div>

        {/* CTA */}
        <div className="mt-16 text-center">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-12 text-white">
            <h2 className="text-3xl font-bold mb-4">Start Transforming Your Workflow</h2>
            <p className="text-lg mb-8 opacity-90">
              Join forward-thinking teams using SpecOrchestrator
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link
                href="/sign-up"
                className="inline-block bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              >
                Get Started Free
              </Link>
              <Link
                href="/contact"
                className="inline-block bg-indigo-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-indigo-800 transition-colors border border-white/20"
              >
                Contact Sales
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
