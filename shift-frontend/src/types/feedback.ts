export interface Questionnaire {
  id: number;
  questionnaireName: string;
  questionnaireCode: string;
  description?: string;
  languages: string[];
  status: boolean;
  startDate?: string;
  endDate?: string;
  responseMode: string;
  allowSingleSubmission: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface QuestionnaireRequest {
  questionnaireName: string;
  questionnaireCode: string;
  description?: string;
  languages: string[];
  status: boolean;
  startDate?: string;
  endDate?: string;
  responseMode: string;
  allowSingleSubmission: boolean;
}

export interface QuestionOption {
  id?: number;
  label?: string;
  value?: string;
  [key: string]: unknown;
}

export interface Question {
  id: number;
  sectionId: number;
  parentQuestionId?: number | null;
  answerType: string;
  mandatory: boolean;
  moduleName?: string;
  option?: QuestionOption[];
  question: string;
  questionName?: string;
  description?: string;
  placeholder?: string;
  defaultValue?: string;
  displayOrder: number;
  translations?: Record<string, unknown>;
  status: boolean;
  feedbackSubQuestion?: Record<string, Question[]>;
}

export interface QuestionRequest {
  sectionId: number;
  parentQuestionId?: number | null;
  answerType: string;
  mandatory: boolean;
  option?: QuestionOption[];
  question: string;
  questionName?: string;
  description?: string;
  placeholder?: string;
  displayOrder: number;
  ticketFor?: string[];
  minSelection?: number;
  maxSelection?: number;
  translations?: Record<string, unknown>;
  status: boolean;
}

export interface Section {
  id: number;
  questionnaireId: number;
  sectionName: string;
  description?: string;
  displayOrder: number;
  status: boolean;
  questions?: Question[];
}

export interface SectionRequest {
  questionnaireId: number;
  sectionName: string;
  description?: string;
  displayOrder: number;
  status: boolean;
}

export interface Invitation {
  id: number;
  questionnaireId: number;
  questionnaireName: string;
  recipientEmail: string;
  uniqueToken: string;
  feedbackLink: string;
  emailSubject: string;
  emailMessage: string;
  emailStatus: string;
  sentAt?: string;
  submittedAt?: string;
  expiresAt?: string;
  createdAt?: string;
}

export interface InvitationRequest {
  questionnaireId: number;
  recipientEmails: string[];
  emailSubject: string;
  emailMessage: string;
  baseFeedbackUrl?: string;
  expiresAt?: string;
}

export interface FeedbackActivity {
  submissionId: number;
  invitationId?: number;
  questionnaireId: number;
  questionnaireName: string;
  respondentName?: string;
  mobileNumber?: string;
  recipientEmail: string;
  invitationCreatedAt?: string;
  submittedAt: string;
  selectedLanguage: string;
  submissionStatus: string;
  emailStatus?: string;
}

export interface QuestionAnswerNode {
  questionId: number;
  question: string;
  answerType: string;
  selectedOptionIds?: number[];
  answerValue?: string;
  subQuestions?: QuestionAnswerNode[];
}

export interface FeedbackSubmissionDetail {
  submissionId: number;
  questionnaireId: number;
  questionnaireName: string;
  respondentName?: string;
  mobileNumber?: string;
  recipientEmail: string;
  selectedLanguage: string;
  submissionStatus?: string;
  submittedAt: string;
  emailStatus?: string;
  hierarchy: QuestionAnswerNode[];
}

export interface PublicQuestionnaireResponse {
  questionnaireId: number;
  questionnaireName: string;
  questionnaireCode?: string;
  description?: string;
  languages: string[];
  responseMode: string;
  allowSingleSubmission?: boolean;
  recipientEmail: string;
  sections: Section[];
}

export interface FeedbackSubmissionRequest {
  respondentName: string;
  mobileNumber: string;
  email: string;
  selectedLanguage: string;
  answers: Array<{
    questionId: number;
    selectedOptionIds?: number[];
    answerValue?: string;
  }>;
}
