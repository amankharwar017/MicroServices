package com.masterservice.validator;

import com.masterservice.entity.*;
import com.masterservice.exception.*;
import com.masterservice.util.FeedbackUtil;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@Component
public class FeedbackValidator {

    public void validateQuestionnaire(Questionnaire q) {
        if (!FeedbackUtil.isValidStatus(q.getStatus())) {
            throw new InvalidQuestionnaireException("Invalid questionnaire status: " + q.getStatus());
        }
        if (!FeedbackUtil.isValidResponseMode(q.getResponseMode())) {
            throw new InvalidQuestionnaireException("Invalid response mode: " + q.getResponseMode());
        }
        if (q.getLanguages() == null || q.getLanguages().isEmpty()) {
            throw new InvalidQuestionnaireException("At least one language must be configured.");
        }
        for (String lang : q.getLanguages()) {
            if (lang == null || lang.isBlank() || lang.length() > 10) {
                throw new InvalidQuestionnaireException("Invalid language code: " + lang);
            }
        }
        if (q.getStartDate() != null && q.getEndDate() != null && q.getEndDate().isBefore(q.getStartDate())) {
            throw new InvalidQuestionnaireException("End date cannot be before start date.");
        }
    }

    public void validateQuestion(FeedbackQuestion question, FeedbackQuestion parent, List<String> supportedLanguages) {
        if (!FeedbackUtil.isValidAnswerType(question.getAnswerType())) {
            throw new InvalidQuestionConfigurationException("Unsupported answer type: " + question.getAnswerType());
        }
        if (!FeedbackUtil.isValidStatus(question.getStatus())) {
            throw new InvalidQuestionConfigurationException("Invalid question status: " + question.getStatus());
        }

        // Validate 3-level max depth (1 = Main, 2 = Sub, 3 = Sub-Sub)
        int depth = 1;
        FeedbackQuestion current = parent;
        while (current != null) {
            depth++;
            if (depth > FeedbackUtil.maxQuestionDepth()) {
                throw new InvalidQuestionConfigurationException(
                        "Maximum question hierarchy depth of " + FeedbackUtil.maxQuestionDepth() + " exceeded.");
            }
            current = current.getParentQuestion();
        }

        // Validate option-based types
        if (FeedbackUtil.isOptionBasedType(question.getAnswerType())) {
            if (question.getOption() == null || question.getOption().isEmpty()) {
                throw new InvalidQuestionConfigurationException(
                        "Options are required for answer type: " + question.getAnswerType());
            }
            validateOptions(question.getOption(), supportedLanguages);
        }

        // Validate min/max selection
        if (question.getMinSelection() != null && question.getMaxSelection() != null
                && question.getMinSelection() > question.getMaxSelection()) {
            throw new InvalidQuestionConfigurationException("minSelection cannot be greater than maxSelection.");
        }

        // Validate translations against questionnaire's configured languages
        if (question.getTranslations() != null && !question.getTranslations().isEmpty()) {
            for (String lang : question.getTranslations().keySet()) {
                if (!supportedLanguages.contains(lang)) {
                    throw new InvalidQuestionConfigurationException(
                            "Translation language '" + lang + "' is not configured in questionnaire.");
                }
            }
        }

        // Validate ticketFor against parent's options
        if (question.getTicketFor() != null && !question.getTicketFor().isEmpty()) {
            if (parent == null) {
                throw new InvalidQuestionConfigurationException("Main questions cannot have ticketFor conditions.");
            }
            Set<Long> parentOptionIds = extractOptionIds(parent.getOption());
            for (Long targetOptionId : question.getTicketFor()) {
                if (!parentOptionIds.contains(targetOptionId)) {
                    throw new InvalidQuestionConfigurationException(
                            "ticketFor optionId " + targetOptionId + " does not exist in parent question.");
                }
            }
        }
    }

    @SuppressWarnings("unchecked")
    private void validateOptions(List<Map<String, Object>> options, List<String> supportedLanguages) {
        Set<Long> seenIds = new HashSet<>();
        for (Map<String, Object> opt : options) {
            Object idObj = opt.get("optionId");
            if (idObj == null) {
                throw new InvalidQuestionConfigurationException("Each option must have an optionId.");
            }
            Long optionId = Long.valueOf(idObj.toString());
            if (!seenIds.add(optionId)) {
                throw new InvalidQuestionConfigurationException("Duplicate optionId: " + optionId);
            }
            Object valueObj = opt.get("value");
            if (valueObj == null || valueObj.toString().isBlank()) {
                throw new InvalidQuestionConfigurationException("Each option must have a non-blank value.");
            }
            Object transObj = opt.get("translations");
            if (transObj instanceof Map<?, ?> transMap) {
                for (Object langObj : transMap.keySet()) {
                    String lang = langObj.toString();
                    if (!supportedLanguages.contains(lang)) {
                        throw new InvalidQuestionConfigurationException(
                                "Option translation language '" + lang + "' is not configured in questionnaire.");
                    }
                }
            }
        }
    }

    public Set<Long> extractOptionIds(List<Map<String, Object>> options) {
        Set<Long> ids = new HashSet<>();
        if (options != null) {
            for (Map<String, Object> opt : options) {
                if (opt.get("optionId") != null) {
                    ids.add(Long.valueOf(opt.get("optionId").toString()));
                }
            }
        }
        return ids;
    }

    public void validateInvitationForAccess(FeedbackInvitation invitation) {
        Questionnaire q = invitation.getQuestionnaire();
        if (!FeedbackUtil.statusActive().equalsIgnoreCase(q.getStatus())) {
            throw new InvalidInvitationException("This questionnaire is currently inactive.");
        }
        LocalDate today = LocalDate.now();
        if (q.getStartDate() != null && today.isBefore(q.getStartDate())) {
            throw new InvalidInvitationException("This questionnaire is not yet open.");
        }
        if (q.getEndDate() != null && today.isAfter(q.getEndDate())) {
            throw new InvalidInvitationException("This questionnaire has expired.");
        }
        if (invitation.getExpiresAt() != null && LocalDateTime.now().isAfter(invitation.getExpiresAt())) {
            throw new InvalidInvitationException("This invitation link has expired.");
        }
        if (Boolean.TRUE.equals(q.getAllowSingleSubmission())
                && FeedbackUtil.emailSubmitted().equalsIgnoreCase(invitation.getEmailStatus())) {
            throw new FeedbackAlreadySubmittedException("Feedback has already been submitted for this invitation.");
        }
    }

    public void validateSubmissionAnswers(Questionnaire questionnaire, String selectedLanguage,
                                          Map<Long, List<Long>> selectedOptionsByQuestion,
                                          Map<Long, String> textAnswersByQuestion) {
        if (!questionnaire.getLanguages().contains(selectedLanguage)) {
            throw new InvalidQuestionnaireException("Selected language '" + selectedLanguage + "' is not supported.");
        }

        Set<Long> validActiveQuestionIds = new HashSet<>();
        for (QuestionSection section : questionnaire.getSections()) {
            if (!FeedbackUtil.statusActive().equalsIgnoreCase(section.getStatus())) {
                continue;
            }
            for (FeedbackQuestion mainQ : section.getQuestions()) {
                if (mainQ.getParentQuestion() == null) {
                    collectActiveQuestionIds(mainQ, validActiveQuestionIds);
                }
            }
        }

        Set<Long> submittedIds = new HashSet<>();
        submittedIds.addAll(selectedOptionsByQuestion.keySet());
        submittedIds.addAll(textAnswersByQuestion.keySet());
        for (Long qId : submittedIds) {
            if (!validActiveQuestionIds.contains(qId)) {
                throw new InvalidQuestionnaireException(
                        "Question ID " + qId + " does not belong to this questionnaire or is inactive.");
            }
        }

        for (QuestionSection section : questionnaire.getSections()) {
            if (!FeedbackUtil.statusActive().equalsIgnoreCase(section.getStatus())) {
                continue;
            }
            for (FeedbackQuestion mainQ : section.getQuestions()) {
                if (mainQ.getParentQuestion() == null && FeedbackUtil.statusActive().equalsIgnoreCase(mainQ.getStatus())) {
                    validateQuestionTree(mainQ, true, selectedOptionsByQuestion, textAnswersByQuestion);
                }
            }
        }
    }

    private void collectActiveQuestionIds(FeedbackQuestion q, Set<Long> validIds) {
        if (!FeedbackUtil.statusActive().equalsIgnoreCase(q.getStatus())) {
            return;
        }
        validIds.add(q.getId());
        if (q.getFeedbackSubQuestion() != null) {
            for (FeedbackQuestion child : q.getFeedbackSubQuestion()) {
                collectActiveQuestionIds(child, validIds);
            }
        }
    }

    private void validateQuestionTree(FeedbackQuestion q, boolean isVisible,
                                      Map<Long, List<Long>> selectedOptionsByQuestion,
                                      Map<Long, String> textAnswersByQuestion) {
        List<Long> selectedOpts = selectedOptionsByQuestion.getOrDefault(q.getId(), List.of());
        String textVal = textAnswersByQuestion.get(q.getId());

        if (!isVisible) {
            if (!selectedOpts.isEmpty() || (textVal != null && !textVal.isBlank())) {
                throw new InvalidQuestionnaireException(
                        "Hidden conditional question must not have answers: " + q.getQuestion());
            }
            if (q.getFeedbackSubQuestion() != null) {
                for (FeedbackQuestion child : q.getFeedbackSubQuestion()) {
                    validateQuestionTree(child, false, selectedOptionsByQuestion, textAnswersByQuestion);
                }
            }
            return;
        }

        if (Boolean.TRUE.equals(q.getMandatory())) {
            boolean hasOption = !selectedOpts.isEmpty();
            boolean hasText = textVal != null && !textVal.isBlank();
            if (!hasOption && !hasText) {
                throw new InvalidQuestionnaireException("Mandatory question not answered: " + q.getQuestion());
            }
        }

        validateAnswerByType(q, selectedOpts, textVal);

        if (q.getMinSelection() != null && !selectedOpts.isEmpty() && selectedOpts.size() < q.getMinSelection()) {
            throw new InvalidQuestionnaireException(
                    "Question '" + q.getQuestion() + "' requires at least " + q.getMinSelection() + " selection(s).");
        }
        if (q.getMaxSelection() != null && selectedOpts.size() > q.getMaxSelection()) {
            throw new InvalidQuestionnaireException(
                    "Question '" + q.getQuestion() + "' allows at most " + q.getMaxSelection() + " selection(s).");
        }

        if (q.getFeedbackSubQuestion() != null) {
            for (FeedbackQuestion child : q.getFeedbackSubQuestion()) {
                if (!FeedbackUtil.statusActive().equalsIgnoreCase(child.getStatus())) {
                    continue;
                }
                boolean childVisible = child.getTicketFor() == null || child.getTicketFor().isEmpty()
                        || child.getTicketFor().stream().anyMatch(selectedOpts::contains);
                validateQuestionTree(child, childVisible, selectedOptionsByQuestion, textAnswersByQuestion);
            }
        }
    }

    private void validateAnswerByType(FeedbackQuestion q, List<Long> selectedOpts, String textVal) {
        String type = q.getAnswerType().toUpperCase();
        if (FeedbackUtil.isOptionBasedType(type)) {
            if (!selectedOpts.isEmpty()) {
                Set<Long> validIds = extractOptionIds(q.getOption());
                for (Long optId : selectedOpts) {
                    if (!validIds.contains(optId)) {
                        throw new InvalidQuestionnaireException(
                                "Invalid optionId " + optId + " for question: " + q.getQuestion());
                    }
                }
                if (!"MULTIPLE_SELECT".equals(type) && selectedOpts.size() > 1) {
                    throw new InvalidQuestionnaireException(
                            "Question '" + q.getQuestion() + "' allows only a single selection.");
                }
            }
            return;
        }

        if (textVal == null || textVal.isBlank()) {
            return;
        }

        switch (type) {
            case "NUMBER" -> {
                try {
                    Double.parseDouble(textVal.trim());
                } catch (NumberFormatException e) {
                    throw new InvalidQuestionnaireException("Invalid number format for question: " + q.getQuestion());
                }
            }
            case "DATE" -> {
                try {
                    LocalDate.parse(textVal.trim());
                } catch (Exception e) {
                    throw new InvalidQuestionnaireException("Invalid date format (expected YYYY-MM-DD) for question: " + q.getQuestion());
                }
            }
            case "TIME" -> {
                try {
                    LocalTime.parse(textVal.trim());
                } catch (Exception e) {
                    throw new InvalidQuestionnaireException("Invalid time format (expected HH:MM[:SS]) for question: " + q.getQuestion());
                }
            }
            case "STAR_RATING" -> {
                try {
                    int rating = Integer.parseInt(textVal.trim());
                    if (rating < 1 || rating > 5) {
                        throw new InvalidQuestionnaireException("Star rating must be between 1 and 5 for question: " + q.getQuestion());
                    }
                } catch (NumberFormatException e) {
                    throw new InvalidQuestionnaireException("Invalid star rating for question: " + q.getQuestion());
                }
            }
            default -> {
                // TEXT_FIELD, TEXT_AREA
            }
        }
    }
}
