
export interface ResourceLink {
  label: string;
  url: string;
}

export interface VideoResource {
  url: string;
  title: string;
}

export interface PracticalNode {
  id: string;
  title: string;
  description: string;
  placeholder: string;
}

export interface Task {
  id: number;
  icon: string;
  title: string;
  shortDesc: string;
  longDesc: string;
  introText: string;
  educationalContent: string;
  startupKnowledge: {
    whatIsIt: string;
    howToDoIt: string;
    proTip: string;
  };
  tools: ResourceLink[];
  videos?: VideoResource[];
  videoSummary?: string;
  downloadableResources?: ResourceLink[];
  placeholder: string;
  aiRole: string;
  roleDescription: string;
  quickPrompts: string[];
  evaluationCriteria: string;
  aiHelpButtonText?: boolean;
  isOptional?: boolean;
  practicalNodes?: PracticalNode[];
  socraticQuestions?: string[]; // New: Questions for Socratic dialogue tasks
  // Static Welcomes
  welcomeProject?: string;
  welcomeTheory?: string;
  theory?: string;
  category?: 'prototype' | 'core' | 'additional'; // New: For sidebar grouping
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  type?: 'text' | 'validation-result' | 'validation-actions' | 'idea-validation-prompt' | 'artifact-validation-prompt' | 'video-suggestion' | 'artifact-review';
  validationData?: EvaluationResult;
  artifactSaved?: boolean;
  artifactRejected?: boolean;
  isHidden?: boolean;
  isRefinePrompt?: boolean;
  videoData?: { url: string; title: string; };
  actionTaken?: boolean;
  fromMode?: AIMode; // Which agent/mode produced this message (used for avatar selection)
}

export type EvaluationGrade = 'Требует доработки' | 'Хорошо' | 'Отлично';

export interface EvaluationResult {
  rating: EvaluationGrade;
  comment: string;
  actionTaken?: boolean; // New: Indicates if an action (e.g., next step, refine) was taken after this evaluation
}

export interface AppFile {
  name: string;
  type: string;
  base64: string;
}

export type AIMode =
  | 'theory'
  | 'project'
  | 'validate-idea'
  | 'validate-artifact'
  | 'generate-prototype'
  | 'critique-node'
  | 'generate-example'
  | 'synthesize-idea'
  | 'presentation-eval'
  | 'presentation-pitch'
  | 'presentation-qa'
  | 'analyze-mvp-type'
  | 'determine-interaction-mode';

export interface QuizResults {
  hasIdea: boolean;
  hasTeam: boolean;
  existingAssets: string[];
  aboutSelf: string;
  presentationFile: AppFile | null; // New: For uploaded presentation file
}

export interface AppState {
  isPersonalized: boolean;
  quizResults: QuizResults | null;
  activeSection: 'presentation' | 'prototype';
  // Use AIMode to support various specialized modes in the application state
  currentInteractionMode: AIMode;
  currentStepId: number;
  completedSteps: number[];
  projectData: Record<number, string>;
  evaluations: Record<number, EvaluationResult>;
  projectName: string;
  chatHistories: Record<number, Record<string, ChatMessage[]>>;
  isAutoGeneratingPrototype?: boolean;
}

// ==================== ТИПЫ ДЛЯ АВТОРИЗАЦИИ И БД ====================

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
  selected_model?: string;
  created_at: string;
  updated_at?: string;
}

export interface LLMModel {
  id: string;
  name: string;
  provider: string;
  is_active: boolean;
  sort_order: number;
  is_free?: boolean;
  context_length?: number;
  created?: number;
}

export interface Artifact {
  id?: string;
  user_id: string;
  task_id: number;
  task_title: string;
  content: string;
  project_name: string;
  created_at: string;
  updated_at?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: UserProfile | null;
  isLoading: boolean;
}
