package com.masterservice.service;

import com.masterservice.dto.PublicQuestionnaireResponseDto;
import com.masterservice.dto.QuestionnaireLanguageResponseDto;
import com.masterservice.dto.QuestionnaireResponseDto;
import com.masterservice.dto.QuestionResponseDto;
import com.masterservice.dto.QuestionOptionResponseDto;
import com.masterservice.dto.SectionResponseDto;
import com.masterservice.entity.FeedbackAnswer;
import com.masterservice.entity.FeedbackInvitation;
import com.masterservice.entity.FeedbackSubmission;
import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionCondition;
import com.masterservice.entity.QuestionOption;
import com.masterservice.entity.QuestionSection;
import com.masterservice.entity.QuestionnaireLanguage;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.repository.FeedbackAnswerRepository;
import com.masterservice.repository.FeedbackInvitationRepository;
import com.masterservice.repository.FeedbackSubmissionRepository;
import com.masterservice.repository.OptionTranslationRepository;
import com.masterservice.repository.QuestionConditionRepository;
import com.masterservice.repository.QuestionRepository;
import com.masterservice.repository.QuestionOptionRepository;
import com.masterservice.repository.QuestionSectionRepository;
import com.masterservice.repository.QuestionTranslationRepository;
import com.masterservice.repository.QuestionnaireLanguageRepository;
import com.masterservice.util.FeedbackUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserFeedbackService {

    private final FeedbackInvitationRepository feedbackInvitationRepository;
    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final QuestionConditionRepository questionConditionRepository;
    private final FeedbackUtil feedbackUtil;
    private final FeedbackAnswerRepository feedbackAnswerRepository;
    private final FeedbackSubmissionRepository feedbackSubmissionRepository;
    private final QuestionnaireLanguageRepository questionnaireLanguageRepository;
    private final QuestionTranslationRepository questionTranslationRepository;
    private final OptionTranslationRepository optionTranslationRepository;
    private final QuestionSectionRepository questionSectionRepository;




    public PublicQuestionnaireResponseDto getPublicQuestionnaire(String token) {
        FeedbackInvitation invitation = feedbackInvitationRepository
                .findBySecureToken(token).orElseThrow(() -> new QuestionHierarchyException("Invalid feedback link"));
        Long questionnaireId = invitation.getQuestionnaire().getId();
        String defaultLanguageCode = questionnaireLanguageRepository
                .findByQuestionnaire_IdAndDefaultLanguageTrue(questionnaireId)
                .map(QuestionnaireLanguage::getLanguageCode).orElse(null);
        return getPublicQuestionnaire(token, defaultLanguageCode);
    }

    public PublicQuestionnaireResponseDto getPublicQuestionnaire(String token, String languageCode) {
        if (token == null || token.isBlank()) {
            throw new QuestionHierarchyException("Invalid feedback link");
        }
        FeedbackInvitation invitation = feedbackInvitationRepository
                .findBySecureToken(token)
                .orElseThrow(() -> new QuestionHierarchyException("Invalid feedback link"));

        if (invitation.getExpiresAt() != null
                && invitation.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new QuestionHierarchyException("Feedback link has expired");
        }

        if ("SUBMITTED".equalsIgnoreCase(invitation.getStatus())
                || invitation.getSubmittedAt() != null) {
            throw new QuestionHierarchyException("Feedback has already been submitted");
        }

        var questionnaire = invitation.getQuestionnaire();

        if (!"ACTIVE".equalsIgnoreCase(questionnaire.getStatus())) {
            throw new QuestionHierarchyException("Questionnaire is not active");
        }

        LocalDate today = LocalDate.now();

        if (questionnaire.getStartDate() != null
                && today.isBefore(questionnaire.getStartDate())) {
            throw new QuestionHierarchyException("Questionnaire is not available yet");
        }

        if (questionnaire.getEndDate() != null
                && today.isAfter(questionnaire.getEndDate())) {
            throw new QuestionHierarchyException("Questionnaire has expired");
        }

        if (languageCode == null || languageCode.isBlank()) {
            languageCode = questionnaireLanguageRepository
                    .findByQuestionnaire_IdAndDefaultLanguageTrue(questionnaire.getId())
                    .map(QuestionnaireLanguage::getLanguageCode)
                    .orElseThrow(() -> new QuestionHierarchyException(
                            "Default questionnaire language is not configured"));
        }

        final String selectedLanguage = languageCode.trim();

        QuestionnaireLanguage selectedLanguageConfig =
                questionnaireLanguageRepository
                        .findByQuestionnaire_IdAndLanguageCode(
                                questionnaire.getId(), selectedLanguage)
                        .orElseThrow(() -> new QuestionHierarchyException(
                                "Selected language is not configured for this questionnaire"));

        List<Question> questions =
                questionRepository.findByQuestionnaire_IdAndActiveTrueOrderByDisplayOrderAsc(
                        questionnaire.getId());

        List<QuestionResponseDto> questionResponses = new ArrayList<>();
        List<QuestionOptionResponseDto> optionResponses = new ArrayList<>();

        for (Question question : questions) {

            QuestionResponseDto questionResponse = new QuestionResponseDto();
            BeanUtils.copyProperties(question, questionResponse);

            questionResponse.setQuestionnaireId(questionnaire.getId());
            questionResponse.setSectionId(
                    question.getSection() != null ? question.getSection().getId() : null);
            questionResponse.setParentQuestionId(
                    question.getParentQuestion() != null
                            ? question.getParentQuestion().getId() : null);

            questionTranslationRepository
                    .findByQuestion_IdAndLanguageCode(
                            question.getId(), selectedLanguage)
                    .ifPresent(translation -> {
                        questionResponse.setQuestionText(translation.getQuestionText());
                        questionResponse.setHelperText(translation.getHelperText());
                        questionResponse.setPlaceholder(translation.getPlaceholder());
                    });

            questionResponses.add(questionResponse);

            List<QuestionOption> options =
                    questionOptionRepository.findByQuestion_IdOrderByDisplayOrderAsc(
                            question.getId());

            for (QuestionOption option : options) {

                if (!option.isActive()) {
                    continue;
                }

                QuestionOptionResponseDto optionResponse =
                        new QuestionOptionResponseDto();

                BeanUtils.copyProperties(option, optionResponse);
                optionResponse.setQuestionId(question.getId());

                optionTranslationRepository
                        .findByQuestionOption_IdAndLanguageCode(
                                option.getId(), selectedLanguage)
                        .ifPresent(translation ->
                                optionResponse.setOptionLabel(
                                        translation.getOptionLabel()));

                optionResponses.add(optionResponse);
            }
        }

        PublicQuestionnaireResponseDto response =
                new PublicQuestionnaireResponseDto();
        QuestionnaireResponseDto questionnaireResponse =
                new QuestionnaireResponseDto();

        BeanUtils.copyProperties(questionnaire, questionnaireResponse);

        questionnaireResponse.setResponseMode(
                validatePublicResponseMode(questionnaire.getResponseMode()));

            questionnaireResponse.setLanguageCode(
                selectedLanguageConfig.getLanguageCode());

        questionnaireResponse.setInstructions(
                selectedLanguageConfig.getInstructions());

        questionnaireResponse.setWelcomeMessage(
                selectedLanguageConfig.getWelcomeMessage());

        questionnaireResponse.setSubmitSuccessMessage(
                selectedLanguageConfig.getSubmitSuccessMessage());

        List<SectionResponseDto> sectionResponses =
                questionSectionRepository
                        .findByQuestionnaire_IdOrderByDisplayOrderAsc(
                                questionnaire.getId())
                        .stream()
                        .filter(QuestionSection::isActive)
                        .map(section -> {
                            SectionResponseDto sectionResponse =
                                    new SectionResponseDto();

                            BeanUtils.copyProperties(section, sectionResponse);

                            sectionResponse.setQuestionnaireId(
                                    questionnaire.getId());

                            return sectionResponse;
                        })
                        .toList();

        response.setQuestionnaire(questionnaireResponse);
        response.setQuestions(questionResponses);
        response.setOptions(optionResponses);
        response.setSections(sectionResponses);

        return response;
    }



    public Set<Long> getVisibleQuestionIds(String token, Map<Long, String> answers) {
        // Validate public invitation and questionnaire availability
        getPublicQuestionnaire(token);
        FeedbackInvitation invitation = feedbackInvitationRepository
                .findBySecureToken(token).orElseThrow(() -> new QuestionHierarchyException("Invalid feedback link"));
        Long questionnaireId = invitation.getQuestionnaire().getId();
        List<Question> questions = questionRepository.findByQuestionnaire_IdAndActiveTrueOrderByDisplayOrderAsc(questionnaireId);
        List<QuestionCondition> conditions = questionConditionRepository.findByQuestion_Questionnaire_IdAndActiveTrueOrderByIdAsc(questionnaireId);
              return feedbackUtil.getVisibleQuestionIds(questions, conditions, answers == null ? java.util.Collections.emptyMap() : answers);
    }

    @Transactional
    public String submitFeedback(
            String token,
            String languageCode,
            Map<Long, String> answers) {

        PublicQuestionnaireResponseDto publicResponse = getPublicQuestionnaire(token, languageCode);
        FeedbackInvitation invitation = feedbackInvitationRepository
                .findBySecureToken(token)
                .orElseThrow(() -> new QuestionHierarchyException("Invalid feedback link"));

        Long questionnaireId = invitation.getQuestionnaire().getId();

        if (feedbackSubmissionRepository.existsByInvitation_Id(invitation.getId())) {
            throw new QuestionHierarchyException("Feedback has already been submitted");
        }

        String submissionLanguage =
                publicResponse.getQuestionnaire().getLanguageCode();

        Map<Long, String> submittedAnswers = answers == null
                ? java.util.Collections.emptyMap()
                : answers;

        List<Question> questions =
                questionRepository.findByQuestionnaire_IdAndActiveTrueOrderByDisplayOrderAsc(
                        questionnaireId);

        List<QuestionCondition> conditions =
                questionConditionRepository
                        .findByQuestion_Questionnaire_IdAndActiveTrueOrderByIdAsc(
                                questionnaireId);

        Set<Long> visibleQuestionIds = feedbackUtil.getVisibleQuestionIds(
                questions, conditions, submittedAnswers);

        for (Long questionId : submittedAnswers.keySet()) {
            if (!visibleQuestionIds.contains(questionId)) {
                throw new QuestionHierarchyException(
                        "Answer provided for hidden question: " + questionId);
            }
        }

        for (Question question : questions) {
            if (!visibleQuestionIds.contains(question.getId())) {
                continue;
            }

            String value = submittedAnswers.get(question.getId());

            if (question.isMandatory() && (value == null || value.isBlank())) {
                throw new QuestionHierarchyException(
                        "Please answer mandatory question: " + question.getQuestionText());
            }
        }

        FeedbackSubmission submission = new FeedbackSubmission();
        submission.setInvitation(invitation);
        submission.setQuestionnaire(invitation.getQuestionnaire());
        submission.setLanguageCode(submissionLanguage);
        submission.setStartedAt(LocalDateTime.now());
        submission.setSubmittedAt(LocalDateTime.now());
        submission.setCompletionStatus("COMPLETED");

        submission = feedbackSubmissionRepository.save(submission);

        List<FeedbackAnswer> feedbackAnswers = new ArrayList<>();

        for (Map.Entry<Long, String> entry : submittedAnswers.entrySet()) {
            Long questionId = entry.getKey();
            String answerValue = entry.getValue();

            Question question = questions.stream()
                    .filter(q -> q.getId().equals(questionId))
                    .findFirst()
                    .orElseThrow(() -> new QuestionHierarchyException("Invalid question"));

            String questionType = question.getQuestionType()
                    .trim().toUpperCase(java.util.Locale.ROOT);

            List<QuestionOption> activeOptions = questionOptionRepository
                    .findByQuestion_IdOrderByDisplayOrderAsc(questionId)
                    .stream()
                    .filter(QuestionOption::isActive)
                    .toList();

            if ("CHECKBOX".equals(questionType)) {
                List<String> selectedValues = answerValue == null
                        ? List.of()
                        : java.util.Arrays.stream(answerValue.split("\\|"))
                        .map(String::trim)
                        .filter(value -> !value.isEmpty())
                        .distinct()
                        .toList();

                if (question.getMinSelection() != null
                        && selectedValues.size() < question.getMinSelection()) {
                    throw new QuestionHierarchyException(
                            "Minimum checkbox selections not met");
                }

                if (question.getMaxSelection() != null
                        && selectedValues.size() > question.getMaxSelection()) {
                    throw new QuestionHierarchyException(
                            "Maximum checkbox selections exceeded");
                }

                for (String selectedValue : selectedValues) {
                    QuestionOption selectedOption = activeOptions.stream()
                            .filter(option -> option.getOptionValue().equals(selectedValue))
                            .findFirst()
                            .orElseThrow(() ->
                                    new QuestionHierarchyException("Invalid checkbox option"));

                    FeedbackAnswer answer = new FeedbackAnswer();
                    answer.setSubmission(submission);
                    answer.setQuestion(question);
                    answer.setSelectedOption(selectedOption);
                    answer.setAnswerValue(selectedValue);
                    feedbackAnswers.add(answer);
                }

            } else if (List.of("DROPDOWN", "RADIO", "EMOJI_RATING", "YES_NO")
                    .contains(questionType)) {

                QuestionOption selectedOption = activeOptions.stream()
                        .filter(option -> option.getOptionValue().equals(answerValue))
                        .findFirst()
                        .orElseThrow(() ->
                                new QuestionHierarchyException(
                                        "Invalid option for question: " + questionId));

                FeedbackAnswer answer = new FeedbackAnswer();
                answer.setSubmission(submission);
                answer.setQuestion(question);
                answer.setSelectedOption(selectedOption);
                answer.setAnswerValue(answerValue);
                feedbackAnswers.add(answer);

            } else {
                FeedbackAnswer answer = new FeedbackAnswer();
                answer.setSubmission(submission);
                answer.setQuestion(question);
                answer.setAnswerValue(answerValue);
                feedbackAnswers.add(answer);
            }
        }

        feedbackAnswerRepository.saveAll(feedbackAnswers);

        invitation.setStatus("SUBMITTED");
        invitation.setSubmittedAt(LocalDateTime.now());
        feedbackInvitationRepository.save(invitation);
        return questionnaireLanguageRepository
                .findByQuestionnaire_IdAndLanguageCode(
                        questionnaireId, submissionLanguage)
                .map(QuestionnaireLanguage::getSubmitSuccessMessage)
                .filter(message -> !message.isBlank())
                .orElse("Feedback submitted successfully");
    }



    public List<QuestionnaireLanguageResponseDto> getPublicQuestionnaireLanguages(String token) {
        PublicQuestionnaireResponseDto publicQuestionnaire = getPublicQuestionnaire(token);
        Long questionnaireId = publicQuestionnaire.getQuestionnaire().getId();
        return questionnaireLanguageRepository
                .findByQuestionnaire_Id(questionnaireId)
                .stream()
                .map(language -> {
                    QuestionnaireLanguageResponseDto response = new QuestionnaireLanguageResponseDto();
                    BeanUtils.copyProperties(language, response);
                    response.setQuestionnaireId(questionnaireId);
                    return response;
                }).toList();
    }

    private String validatePublicResponseMode(String responseMode) {

        if (responseMode == null || responseMode.isBlank()) {
            return "STEP_BY_STEP";
        }
        String mode = responseMode.trim().toUpperCase(java.util.Locale.ROOT);

        if (!List.of("STEP_BY_STEP", "ALL_QUESTIONS", "SECTION_WISE")
                .contains(mode)) {
            throw new QuestionHierarchyException(
                    "Invalid questionnaire response mode: " + responseMode);
        }

        return mode;
    }

}
