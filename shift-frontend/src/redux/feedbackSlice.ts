import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  createQuestionnaireApi,
  deleteQuestionnaireApi,
  getQuestionnaires,
  parseFeedbackError,
  updateQuestionnaireApi,
} from "../app/feedback-api";
import type { Questionnaire, QuestionnaireRequest } from "../types/feedback";

interface FeedbackState {
  questionnaires: Questionnaire[];
  loading: boolean;
  error: string | null;
}

const initialState: FeedbackState = {
  questionnaires: [],
  loading: false,
  error: null,
};

export const fetchQuestionnaires = createAsyncThunk(
  "feedback/fetchQuestionnaires",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await getQuestionnaires();
      return data;
    } catch (err) {
      return rejectWithValue(parseFeedbackError(err, "Failed to load questionnaires"));
    }
  }
);

export const createQuestionnaire = createAsyncThunk(
  "feedback/createQuestionnaire",
  async (dto: QuestionnaireRequest, { rejectWithValue }) => {
    try {
      const { data } = await createQuestionnaireApi(dto);
      return data;
    } catch (err) {
      return rejectWithValue(parseFeedbackError(err, "Failed to create questionnaire"));
    }
  }
);

export const updateQuestionnaire = createAsyncThunk(
  "feedback/updateQuestionnaire",
  async ({ id, dto }: { id: number; dto: QuestionnaireRequest }, { rejectWithValue }) => {
    try {
      const { data } = await updateQuestionnaireApi(id, dto);
      return data;
    } catch (err) {
      return rejectWithValue(parseFeedbackError(err, "Failed to update questionnaire"));
    }
  }
);

export const removeQuestionnaire = createAsyncThunk(
  "feedback/removeQuestionnaire",
  async (id: number, { rejectWithValue }) => {
    try {
      await deleteQuestionnaireApi(id);
      return id;
    } catch (err) {
      return rejectWithValue(parseFeedbackError(err, "Failed to delete questionnaire"));
    }
  }
);

const feedbackSlice = createSlice({
  name: "feedback",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchQuestionnaires.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchQuestionnaires.fulfilled, (state, action) => {
        state.loading = false;
        state.questionnaires = action.payload;
      })
      .addCase(fetchQuestionnaires.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || "Failed to load questionnaires";
      })
      .addCase(createQuestionnaire.fulfilled, (state, action) => {
        state.questionnaires.unshift(action.payload);
      })
      .addCase(updateQuestionnaire.fulfilled, (state, action) => {
        const idx = state.questionnaires.findIndex((q) => q.id === action.payload.id);
        if (idx !== -1) state.questionnaires[idx] = action.payload;
      })
      .addCase(removeQuestionnaire.fulfilled, (state, action) => {
        const idx = state.questionnaires.findIndex((q) => q.id === action.payload);
        if (idx !== -1) state.questionnaires[idx].status = false;
      });
  },
});

export default feedbackSlice.reducer;
