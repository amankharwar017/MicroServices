import axios from "axios";
import type {
  FeedbackActivity,
  FeedbackSubmissionDetail,
  FeedbackSubmissionRequest,
  Invitation,
  InvitationRequest,
  PublicQuestionnaireResponse,
  Question,
  QuestionRequest,
  Questionnaire,
  QuestionnaireRequest,
  Section,
  SectionRequest,
} from "../types/feedback";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "https://api-gateway-b427.onrender.com",
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

export const parseFeedbackError = (err: unknown, fallback = "Something went wrong"): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; error?: string } | undefined;
    return data?.message || data?.error || err.message || fallback;
  }
  return err instanceof Error ? err.message : fallback;
};

// Questionnaires
export const getQuestionnaires = () =>
  axiosInstance.get<Questionnaire[]>("/master/api/admin/questionnaires");

export const createQuestionnaireApi = (dto: QuestionnaireRequest) =>
  axiosInstance.post<Questionnaire>("/master/api/admin/questionnaires", dto);

export const updateQuestionnaireApi = (id: number, dto: QuestionnaireRequest) =>
  axiosInstance.put<Questionnaire>(`/master/api/admin/questionnaires/${id}`, dto);

export const deleteQuestionnaireApi = (id: number) =>
  axiosInstance.delete<void>(`/master/api/admin/questionnaires/${id}`);

// Sections
export const getSectionsByQuestionnaire = (questionnaireId: number) =>
  axiosInstance.get<Section[]>(`/master/api/admin/sections/questionnaire/${questionnaireId}`);

export const createSectionApi = (dto: SectionRequest) =>
  axiosInstance.post<Section>("/master/api/admin/sections", dto);

export const updateSectionApi = (id: number, dto: SectionRequest) =>
  axiosInstance.put<Section>(`/master/api/admin/sections/${id}`, dto);

export const deleteSectionApi = (id: number) =>
  axiosInstance.delete<void>(`/master/api/admin/sections/${id}`);

// Questions
export const getQuestionsBySection = (sectionId: number) =>
  axiosInstance.get<Question[]>(`/master/api/admin/questions/section/${sectionId}`);

export const createQuestionApi = (dto: QuestionRequest) =>
  axiosInstance.post<Question>("/master/api/admin/questions", dto);

export const updateQuestionApi = (id: number, dto: QuestionRequest) =>
  axiosInstance.put<Question>(`/master/api/admin/questions/${id}`, dto);

export const deleteQuestionApi = (id: number) =>
  axiosInstance.delete<void>(`/master/api/admin/questions/${id}`);

// Email Invitations
export const sendInvitationsApi = (dto: InvitationRequest) =>
  axiosInstance.post<Invitation[]>("/master/api/admin/invitations/send", dto);

export const resendInvitationApi = (id: number, baseFeedbackUrl?: string) =>
  axiosInstance.post<Invitation>(`/master/api/admin/invitations/${id}/resend`, null, {
    params: baseFeedbackUrl ? { baseFeedbackUrl } : undefined,
  });

export const searchInvitationsApi = (params: {
  questionnaireId?: number;
  emailStatus?: string;
  search?: string;
  page?: number;
  size?: number;
}) =>
  axiosInstance.get<{ content: Invitation[]; totalElements: number }>("/master/api/admin/invitations", {
    params,
  });

// Feedback Activity
export const getFeedbackActivityApi = (params: {
  questionnaireId?: number;
  language?: string;
  emailStatus?: string;
  submissionStatus?: string;
  search?: string;
  page?: number;
  size?: number;
}) =>
  axiosInstance.get<{ content: FeedbackActivity[]; totalElements: number }>("/master/api/admin/feedback-activity", {
    params,
  });

export const getFeedbackSubmissionDetailApi = (submissionId: number) =>
  axiosInstance.get<FeedbackSubmissionDetail>(`/master/api/admin/feedback-activity/${submissionId}`);

// Public Feedback Form (no auth required)
const publicAxios = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "https://api-gateway-b427.onrender.com",
});

export const getPublicQuestionnaireApi = (token: string) =>
  publicAxios.get<PublicQuestionnaireResponse>(`/master/api/public/feedback/${token}`);

export const submitPublicFeedbackApi = (token: string, dto: FeedbackSubmissionRequest) =>
  publicAxios.post<{ message: string }>(`/master/api/public/feedback/${token}/submit`, dto);
