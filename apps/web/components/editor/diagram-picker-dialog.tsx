'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DiagramPickerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (_template: string) => void;
}

const DIAGRAM_TEMPLATES = [
  {
    type: 'flowchart',
    name: 'Flowchart',
    description: 'Process flows and decision trees',
    template: `\`\`\`mermaid
graph TD
  A[Start] --> B{Decision}
  B -->|Yes| C[Action 1]
  B -->|No| D[Action 2]
  C --> E[End]
  D --> E
\`\`\``,
  },
  {
    type: 'sequence',
    name: 'Sequence Diagram',
    description: 'Interactions between components over time',
    template: `\`\`\`mermaid
sequenceDiagram
  participant User
  participant Frontend
  participant Backend
  participant Database

  User->>Frontend: Request data
  Frontend->>Backend: API call
  Backend->>Database: Query
  Database-->>Backend: Results
  Backend-->>Frontend: Response
  Frontend-->>User: Display
\`\`\``,
  },
  {
    type: 'class',
    name: 'Class Diagram',
    description: 'Class structures and relationships',
    template: `\`\`\`mermaid
classDiagram
  class User {
    +String id
    +String name
    +String email
    +login()
    +logout()
  }

  class Workspace {
    +String id
    +String name
    +getMembers()
  }

  User --> Workspace : belongs to
\`\`\``,
  },
  {
    type: 'entity',
    name: 'Entity Relationship',
    description: 'Database schema and relationships',
    template: `\`\`\`mermaid
erDiagram
  USER ||--o{ WORKSPACE : creates
  WORKSPACE ||--o{ DOCUMENT : contains
  USER ||--o{ COMMENT : writes
  DOCUMENT ||--o{ COMMENT : has

  USER {
    string id PK
    string name
    string email
  }

  WORKSPACE {
    string id PK
    string name
    string organization_id FK
  }

  DOCUMENT {
    string id PK
    string workspace_id FK
    string type
    string title
  }
\`\`\``,
  },
  {
    type: 'state',
    name: 'State Diagram',
    description: 'State transitions and workflows',
    template: `\`\`\`mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> InReview : Submit
  InReview --> Approved : Approve
  InReview --> Draft : Request Changes
  Approved --> Published : Publish
  Published --> Archived : Archive
  Archived --> [*]
\`\`\``,
  },
  {
    type: 'gantt',
    name: 'Gantt Chart',
    description: 'Project timeline and milestones',
    template: `\`\`\`mermaid
gantt
  title Project Timeline
  dateFormat YYYY-MM-DD
  section Planning
    Requirements :a1, 2025-01-01, 7d
    Architecture :a2, after a1, 5d
  section Development
    Backend :b1, after a2, 14d
    Frontend :b2, after a2, 14d
  section Testing
    QA Testing :c1, after b1, 7d
\`\`\``,
  },
  {
    type: 'pie',
    name: 'Pie Chart',
    description: 'Data distribution and proportions',
    template: `\`\`\`mermaid
pie title Distribution
  "Category A" : 45
  "Category B" : 30
  "Category C" : 15
  "Category D" : 10
\`\`\``,
  },
  {
    type: 'journey',
    name: 'User Journey',
    description: 'User experience and interactions',
    template: `\`\`\`mermaid
journey
  title User Journey: Sign Up Flow
  section Discovery
    Visit website: 5: User
    Read features: 4: User
  section Registration
    Fill signup form: 3: User
    Verify email: 4: User
  section Onboarding
    Create workspace: 5: User
    Invite team: 4: User
\`\`\``,
  },
];

export function DiagramPickerDialog({ isOpen, onClose, onInsert }: DiagramPickerDialogProps) {
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const handleInsert = () => {
    const selected = DIAGRAM_TEMPLATES.find((t) => t.type === selectedType);
    if (selected) {
      onInsert(selected.template);
      onClose();
      setSelectedType(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold">Insert Diagram</h2>
            <p className="text-sm text-gray-600 mt-1">
              Choose a diagram type to insert into your document
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Diagram Grid */}
        <div className="grid grid-cols-2 gap-4 p-6 overflow-y-auto max-h-[500px]">
          {DIAGRAM_TEMPLATES.map((diagram) => (
            <button
              key={diagram.type}
              onClick={() => setSelectedType(diagram.type)}
              className={`text-left p-4 border rounded-lg hover:border-primary transition-colors ${
                selectedType === diagram.type ? 'border-primary bg-indigo-50' : ''
              }`}
            >
              <h3 className="font-semibold text-sm mb-1">{diagram.name}</h3>
              <p className="text-xs text-gray-600 mb-3">{diagram.description}</p>
              <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto max-h-32 overflow-y-auto">
                {diagram.template}
              </pre>
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-6 border-t bg-gray-50">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleInsert} disabled={!selectedType}>
            Insert Diagram
          </Button>
        </div>
      </div>
    </div>
  );
}
