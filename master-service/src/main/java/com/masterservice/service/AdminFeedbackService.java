package com.masterservice.service;

import com.masterservice.dto.OptionTranslationRequestDto;
import com.masterservice.dto.OptionTranslationResponseDto;
import com.masterservice.dto.QuestionConditionRequestDto;
import com.masterservice.dto.QuestionConditionResponseDto;
import com.masterservice.dto.QuestionOptionRequestDto;
import com.masterservice.dto.QuestionOptionResponseDto;
import com.masterservice.dto.QuestionOrderRequestDto;
import com.masterservice.dto.QuestionRequestDto;
import com.masterservice.dto.QuestionResponseDto;
import com.masterservice.dto.QuestionTranslationRequestDto;
import com.masterservice.dto.QuestionTranslationResponseDto;
import com.masterservice.dto.QuestionnaireLanguageRequestDto;
import com.masterservice.dto.QuestionnaireLanguageResponseDto;
import com.masterservice.dto.QuestionnaireRequestDto;
import com.masterservice.dto.QuestionnaireResponseDto;
import com.masterservice.dto.SectionRequestDto;
import com.masterservice.dto.SectionResponseDto;
import com.masterservice.entity.OptionTranslation;
import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionCondition;
import com.masterservice.entity.QuestionOption;
import com.masterservice.entity.QuestionSection;
import com.masterservice.entity.QuestionTranslation;
import com.masterservice.entity.Questionnaire;
import com.masterservice.entity.QuestionnaireLanguage;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.exception.QuestionNotFoundException;
import com.masterservice.exception.QuestionOptionNotFoundException;
import com.masterservice.exception.QuestionnaireCodeAlreadyExistsException;
import com.masterservice.exception.QuestionnaireNotFoundException;
import com.masterservice.exception.SectionNotFoundException;
import com.masterservice.repository.OptionTranslationRepository;
import com.masterservice.repository.QuestionConditionRepository;
import com.masterservice.repository.QuestionOptionRepository;
import com.masterservice.repository.QuestionRepository;
import com.masterservice.repository.QuestionSectionRepository;
import com.masterservice.repository.QuestionTranslationRepository;
import com.masterservice.repository.QuestionnaireLanguageRepository;
import com.masterservice.repository.QuestionnaireRepository;
import com.masterservice.util.FeedbackUtil;
import com.masterservice.validator.QuestionValidator;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminFeedbackService {

    private final QuestionnaireRepository questionnaireRepository;
    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final QuestionSectionRepository questionSectionRepository;
    private final QuestionConditionRepository questionConditionRepository;
    private final QuestionnaireLanguageRepository questionnaireLanguageRepository;
    private final QuestionTranslationRepository questionTranslationRepository;
    private final OptionTranslationRepository optionTranslationRepository;
    private final FeedbackUtil feedbackUtil;
    private final QuestionValidator questionValidator;

    private String validateResponseMode(String responseMode) {
        if (responseMode == null || responseMode.isBlank()) {
            return "STEP_BY_STEP";
        }
        String mode = responseMode.trim().toUpperCase(Locale.ROOT);
        if (!List.of("STEP_BY_STEP", "ALL_QUESTIONS", "SECTION_WISE"
        ).contains(mode)) {
            throw new QuestionHierarchyException("Invalid response mode: " + responseMode);
        }
        return mode;
    }


    public QuestionnaireResponseDto createQuestionnaire(QuestionnaireRequestDto request) {
        if (questionnaireRepository.existsByQuestionnaireCode(request.getQuestionnaireCode())) {
            throw new QuestionnaireCodeAlreadyExistsException("Questionnaire code already exists: " + request.getQuestionnaireCode());
        }
        request.setResponseMode(validateResponseMode(request.getResponseMode()));
        Questionnaire questionnaire = new Questionnaire();
        BeanUtils.copyProperties(request, questionnaire);
        questionnaire.setCreatedAt(LocalDateTime.now());
        Questionnaire savedQuestionnaire = questionnaireRepository.save(questionnaire);
        QuestionnaireResponseDto response = new QuestionnaireResponseDto();
        BeanUtils.copyProperties(savedQuestionnaire, response);

        return response;
    }

    public List<QuestionnaireResponseDto> getAllQuestionnaires() {
        return questionnaireRepository.findAll().stream().map(questionnaire -> {
            QuestionnaireResponseDto response = new QuestionnaireResponseDto();
            BeanUtils.copyProperties(questionnaire, response);
            return response;
        }).toList();
    }

    public QuestionnaireResponseDto getQuestionnaireById(Long id) {
        Questionnaire questionnaire = questionnaireRepository.findById(id).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + id));
        QuestionnaireResponseDto response = new QuestionnaireResponseDto();
        BeanUtils.copyProperties(questionnaire, response);
        return response;
    }

    public QuestionnaireResponseDto updateQuestionnaire(Long id, QuestionnaireRequestDto request) {

        Questionnaire questionnaire = questionnaireRepository.findById(id).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + id));
        if (questionnaireRepository.existsByQuestionnaireCodeAndIdNot(request.getQuestionnaireCode(), id)) {
            throw new QuestionnaireCodeAlreadyExistsException("Questionnaire code already exists: " + request.getQuestionnaireCode());
        }
        if (request.getResponseMode() != null && !request.getResponseMode().isBlank()) {
            request.setResponseMode(validateResponseMode(request.getResponseMode()));
        }
        BeanUtils.copyProperties(request, questionnaire);
        questionnaire.setUpdatedAt(LocalDateTime.now());
        Questionnaire updatedQuestionnaire = questionnaireRepository.save(questionnaire);
        QuestionnaireResponseDto response = new QuestionnaireResponseDto();
        BeanUtils.copyProperties(updatedQuestionnaire, response);

        return response;
    }

    public void deleteQuestionnaire(Long id) {
        Questionnaire questionnaire = questionnaireRepository.findById(id).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + id));
        questionnaireRepository.delete(questionnaire);
    }

    public QuestionResponseDto createQuestion(QuestionRequestDto request) {
        Questionnaire questionnaire = questionnaireRepository.findById(request.getQuestionnaireId()).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found"));
        request.setQuestionType(questionValidator.validateQuestionType(request.getQuestionType()));
        questionValidator.validateQuestionConfiguration(request);
        Question question = new Question();
        BeanUtils.copyProperties(request, question);
        question.setQuestionnaire(questionnaire);
        if (request.getSectionId() != null) {
            QuestionSection section = questionSectionRepository.findById(request.getSectionId()).orElseThrow(() -> new SectionNotFoundException("Section not found"));
            if (!section.getQuestionnaire().getId().equals(questionnaire.getId())) {
                throw new QuestionHierarchyException("Section must belong to the same questionnaire");
            }
            question.setSection(section);
        }
        if (request.getParentQuestionId() != null) {
            Question parent = questionRepository.findById(request.getParentQuestionId()).orElseThrow(() -> new QuestionNotFoundException("Parent question not found"));

            if (!parent.getQuestionnaire().getId().equals(request.getQuestionnaireId())) {
                throw new QuestionHierarchyException("Parent question must belong to the same questionnaire");
            }

            if (parent.getQuestionLevel() >= 3) {
                throw new QuestionHierarchyException("Maximum question hierarchy level is 3");
            }
            question.setParentQuestion(parent);
            question.setQuestionLevel(parent.getQuestionLevel() + 1);
        } else {
            question.setQuestionLevel(1);
        }
        Question savedQuestion = questionRepository.save(question);
        QuestionResponseDto response = new QuestionResponseDto();
        BeanUtils.copyProperties(savedQuestion, response);
        response.setQuestionnaireId(questionnaire.getId());
        response.setSectionId(savedQuestion.getSection() != null ? savedQuestion.getSection().getId() : null);
        response.setParentQuestionId(savedQuestion.getParentQuestion() != null ? savedQuestion.getParentQuestion().getId() : null);

        return response;
    }


    public QuestionResponseDto updateQuestion(Long id, QuestionRequestDto request) {
        Question question = questionRepository.findById(id).orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        String updatedType = questionValidator.validateQuestionType(request.getQuestionType());
        questionValidator.validateQuestionTypeChange(question, updatedType);
        request.setQuestionType(updatedType);
        questionValidator.validateQuestionConfiguration(request);
        Questionnaire questionnaire = questionnaireRepository.findById(request.getQuestionnaireId()).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found"));
        List<Question> descendants = feedbackUtil.getDescendants(id);
        if (!question.getQuestionnaire().getId().equals(questionnaire.getId()) && !descendants.isEmpty()) {
            throw new QuestionHierarchyException("Cannot move question to another questionnaire because it has child questions");
        }
        Question parent = null;
        if (request.getParentQuestionId() != null) {
            parent = questionRepository.findById(request.getParentQuestionId()).orElseThrow(() -> new QuestionNotFoundException("Parent question not found"));
            if (parent.getId().equals(id)) {
                throw new QuestionHierarchyException("A question cannot be its own parent");
            }
            if (!parent.getQuestionnaire().getId().equals(questionnaire.getId())) {
                throw new QuestionHierarchyException("Parent question must belong to the same questionnaire");
            }
            for (Question child : descendants) {
                if (child.getId().equals(parent.getId())) {
                    throw new QuestionHierarchyException("A question cannot be moved under its own child");
                }
            }
        }
        int newLevel = parent == null ? 1 : parent.getQuestionLevel() + 1;
        int subtreeHeight = feedbackUtil.getSubtreeHeight(id);
        if (newLevel + subtreeHeight > 3) {
            throw new QuestionHierarchyException("Maximum 3 question hierarchy levels are allowed");
        }
        QuestionSection section = null;

        if (request.getSectionId() != null) {
            section = questionSectionRepository.findById(request.getSectionId()).orElseThrow(() -> new SectionNotFoundException("Section not found"));
            if (!section.getQuestionnaire().getId().equals(questionnaire.getId())) {
                throw new QuestionHierarchyException("Section must belong to the same questionnaire");
            }
        }
        BeanUtils.copyProperties(request, question);
        question.setQuestionnaire(questionnaire);
        question.setSection(section);
        question.setParentQuestion(parent);
        question.setQuestionLevel(newLevel);
        Question updatedQuestion = questionRepository.save(question);
        feedbackUtil.updateChildLevels(updatedQuestion);
        QuestionResponseDto response = new QuestionResponseDto();
        BeanUtils.copyProperties(updatedQuestion, response);
        response.setQuestionnaireId(questionnaire.getId());
        response.setSectionId(section != null ? section.getId() : null);
        response.setParentQuestionId(parent != null ? parent.getId() : null);

        return response;
    }


    public List<QuestionResponseDto> getQuestionsByQuestionnaire(Long questionnaireId) {
        if (!questionnaireRepository.existsById(questionnaireId)) {
            throw new QuestionnaireNotFoundException("Questionnaire not found");
        }
        return questionRepository.findByQuestionnaire_IdOrderByDisplayOrderAsc(questionnaireId).stream().map(question -> {
            QuestionResponseDto response = new QuestionResponseDto();
            BeanUtils.copyProperties(question, response);
            response.setQuestionnaireId(question.getQuestionnaire().getId());
            response.setSectionId(question.getSection() != null ? question.getSection().getId() : null);
            response.setParentQuestionId(question.getParentQuestion() != null ? question.getParentQuestion().getId() : null);
            return response;
        }).toList();
    }

    public QuestionOptionResponseDto createQuestionOption(QuestionOptionRequestDto request) {
        Question question = questionRepository.findById(request.getQuestionId()).orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        questionValidator.validateOptionSupport(question.getQuestionType());
        QuestionOption option = new QuestionOption();
        BeanUtils.copyProperties(request, option);
        option.setQuestion(question);
        QuestionOption saved = questionOptionRepository.save(option);
        QuestionOptionResponseDto response = new QuestionOptionResponseDto();
        BeanUtils.copyProperties(saved, response);
        response.setQuestionId(question.getId());

        return response;
    }

    public List<QuestionOptionResponseDto> getQuestionOptions(Long questionId) {
        if (!questionRepository.existsById(questionId)) throw new QuestionNotFoundException("Question not found");
        return questionOptionRepository.findByQuestion_IdOrderByDisplayOrderAsc(questionId).stream().map(option -> {
            QuestionOptionResponseDto response = new QuestionOptionResponseDto();
            BeanUtils.copyProperties(option, response);
            response.setQuestionId(questionId);
            return response;
        }).toList();
    }

    public QuestionOptionResponseDto updateQuestionOption(Long id, QuestionOptionRequestDto request) {
        QuestionOption option = questionOptionRepository.findById(id).orElseThrow(() -> new QuestionOptionNotFoundException("Question option not found"));
        Question question = questionRepository.findById(request.getQuestionId()).orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        questionValidator.validateOptionSupport(question.getQuestionType());
        BeanUtils.copyProperties(request, option);
        option.setQuestion(question);
        QuestionOption updated = questionOptionRepository.save(option);
        QuestionOptionResponseDto response = new QuestionOptionResponseDto();
        BeanUtils.copyProperties(updated, response);
        response.setQuestionId(question.getId());

        return response;
    }

    public void deleteQuestionOption(Long id) {
        QuestionOption option = questionOptionRepository.findById(id).orElseThrow(() -> new QuestionOptionNotFoundException("Question option not found"));
        questionOptionRepository.delete(option);
    }

    public void deleteQuestion(Long id) {
        Question question = questionRepository.findById(id).orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        question.setActive(false);
        questionRepository.save(question);
        List<Question> descendants = feedbackUtil.getDescendants(id);
        for (Question child : descendants) {
            child.setActive(false);
        }
        questionRepository.saveAll(descendants);
    }


    public SectionResponseDto createSection(Long questionnaireId, SectionRequestDto request) {
        Questionnaire questionnaire = questionnaireRepository.findById(questionnaireId).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found"));
        QuestionSection section = new QuestionSection();
        BeanUtils.copyProperties(request, section);
        section.setQuestionnaire(questionnaire);
        QuestionSection savedSection = questionSectionRepository.save(section);
        SectionResponseDto response = new SectionResponseDto();
        BeanUtils.copyProperties(savedSection, response);
        response.setQuestionnaireId(questionnaire.getId());
        return response;
    }

    public List<SectionResponseDto> getSectionsByQuestionnaire(Long questionnaireId) {
        if (!questionnaireRepository.existsById(questionnaireId))
            throw new QuestionnaireNotFoundException("Questionnaire not found");
        return questionSectionRepository.findByQuestionnaire_IdOrderByDisplayOrderAsc(questionnaireId)
                .stream().map(section -> {
                    SectionResponseDto response = new SectionResponseDto();
                    BeanUtils.copyProperties(section, response);
                    response.setQuestionnaireId(section.getQuestionnaire().getId());
                    return response;
                }).toList();
    }


    public SectionResponseDto updateSection(Long sectionId, SectionRequestDto request) {
        QuestionSection section = questionSectionRepository.findById(sectionId).orElseThrow(() -> new SectionNotFoundException("Section not found"));
        BeanUtils.copyProperties(request, section);
        QuestionSection updatedSection = questionSectionRepository.save(section);
        SectionResponseDto response = new SectionResponseDto();
        BeanUtils.copyProperties(updatedSection, response);
        response.setQuestionnaireId(updatedSection.getQuestionnaire().getId());

        return response;
    }

    public void deleteSection(Long sectionId) {
        QuestionSection section = questionSectionRepository.findById(sectionId).orElseThrow(() -> new SectionNotFoundException("Section not found"));
        section.setActive(false);
        questionSectionRepository.save(section);
    }

    public void reorderQuestions(Long questionnaireId, List<QuestionOrderRequestDto> requests) {
        if (!questionnaireRepository.existsById(questionnaireId)) {
            throw new QuestionnaireNotFoundException("Questionnaire not found");
        }
        List<Question> questions = requests.stream().map(request -> {
            Question question = questionRepository.findById(request.getQuestionId()).orElseThrow(() -> new QuestionNotFoundException("Question not found"));
            if (!question.getQuestionnaire().getId().equals(questionnaireId)) {
                throw new QuestionHierarchyException("Question does not belong to this questionnaire");
            }
            if (request.getDisplayOrder() == null || request.getDisplayOrder() < 1) {
                throw new QuestionHierarchyException("Display order must be greater than zero");
            }
            question.setDisplayOrder(request.getDisplayOrder());
            return question;
        }).toList();
        questionRepository.saveAll(questions);
    }

    public QuestionConditionResponseDto createQuestionCondition(QuestionConditionRequestDto request) {
        questionValidator.validateQuestionCondition(request);
        Question question = questionRepository.findById(request.getQuestionId()).orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        Question sourceQuestion = questionRepository.findById(request.getSourceQuestionId()).orElseThrow(() -> new QuestionNotFoundException("Source question not found"));
        questionValidator.validateConditionValue(sourceQuestion, request.getConditionOperator(), request.getConditionValue());
        if (!question.getQuestionnaire().getId().equals(sourceQuestion.getQuestionnaire().getId())) {
            throw new QuestionHierarchyException("Both questions must belong to the same questionnaire");
        }
        if (question.getId().equals(sourceQuestion.getId())) {
            throw new QuestionHierarchyException("A question cannot be its own source question");
        }
        List<Question> descendants = feedbackUtil.getDescendants(question.getId());
        if (descendants.stream().anyMatch(child -> child.getId().equals(sourceQuestion.getId()))) {
            throw new QuestionHierarchyException("A child question cannot be the source of its parent question");
        }
        boolean circularDependency = feedbackUtil.wouldCreateCircularDependency(questionConditionRepository.findAll(), sourceQuestion.getId(), question.getId(), null);
        questionValidator.validateCircularDependency(circularDependency);
        String conditionOperator = request.getConditionOperator().trim().toUpperCase(Locale.ROOT);
        String conditionValue = request.getConditionValue().trim();
        boolean conditionExists = questionConditionRepository.existsByQuestion_IdAndSourceQuestion_IdAndConditionOperatorAndConditionValueAndActiveTrue(
                question.getId(), sourceQuestion.getId(), conditionOperator, conditionValue);
        if (conditionExists) {
            throw new QuestionHierarchyException("This question condition already exists");
        }
        QuestionCondition condition = new QuestionCondition();
        BeanUtils.copyProperties(request, condition);
        condition.setQuestion(question);
        condition.setSourceQuestion(sourceQuestion);
        condition.setConditionOperator(request.getConditionOperator().trim().toUpperCase(Locale.ROOT));
        condition.setLogicalOperator(request.getLogicalOperator() == null
                ? "AND" : request.getLogicalOperator().trim().toUpperCase(Locale.ROOT));
        QuestionCondition saved = questionConditionRepository.save(condition);
        QuestionConditionResponseDto response = new QuestionConditionResponseDto();
        BeanUtils.copyProperties(saved, response);
        response.setQuestionId(question.getId());
        response.setSourceQuestionId(sourceQuestion.getId());
        return response;
    }

    public List<QuestionConditionResponseDto> getQuestionConditions(Long questionId) {
        if (!questionRepository.existsById(questionId)) {
            throw new QuestionNotFoundException("Question not found");
        }
        return questionConditionRepository.findByQuestion_IdAndActiveTrue(questionId)
                .stream().map(condition -> {
                    QuestionConditionResponseDto response = new QuestionConditionResponseDto();
                    BeanUtils.copyProperties(condition, response);
                    response.setQuestionId(condition.getQuestion().getId());
                    response.setSourceQuestionId(condition.getSourceQuestion().getId());
                    return response;
                }).toList();
    }


    public QuestionConditionResponseDto updateQuestionCondition(Long conditionId, QuestionConditionRequestDto request) {
        questionValidator.validateQuestionCondition(request);
        QuestionCondition condition = questionConditionRepository
                .findByIdAndActiveTrue(conditionId).orElseThrow(() -> new QuestionHierarchyException("Active question condition not found"));
        Question question = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        Question sourceQuestion = questionRepository.findById(request.getSourceQuestionId())
                .orElseThrow(() -> new QuestionNotFoundException("Source question not found"));
        questionValidator.validateConditionValue(sourceQuestion, request.getConditionOperator(), request.getConditionValue());
        if (!question.getQuestionnaire().getId().equals(sourceQuestion.getQuestionnaire().getId())) {
            throw new QuestionHierarchyException("Both questions must belong to the same questionnaire");
        }
        if (question.getId().equals(sourceQuestion.getId())) {
            throw new QuestionHierarchyException("A question cannot be its own source question");
        }
        List<Question> descendants = feedbackUtil.getDescendants(question.getId());
        if (descendants.stream().anyMatch(child -> child.getId().equals(sourceQuestion.getId()))) {
            throw new QuestionHierarchyException("A child question cannot be the source of its parent question");
        }
        boolean circularDependency = feedbackUtil.wouldCreateCircularDependency(questionConditionRepository.findAll(), sourceQuestion.getId(), question.getId(), conditionId);
        questionValidator.validateCircularDependency(circularDependency);
        String operator = request.getConditionOperator().trim().toUpperCase(Locale.ROOT);
        String value = request.getConditionValue().trim();
        boolean duplicate = questionConditionRepository.existsByQuestion_IdAndSourceQuestion_IdAndConditionOperatorAndConditionValueAndIdNotAndActiveTrue(
                question.getId(), sourceQuestion.getId(), operator, value, conditionId);
        if (duplicate) {
            throw new QuestionHierarchyException("This question condition already exists");
        }
        BeanUtils.copyProperties(request, condition);
        condition.setQuestion(question);
        condition.setSourceQuestion(sourceQuestion);
        condition.setConditionOperator(operator);
        condition.setConditionValue(value);
        condition.setLogicalOperator(request.getLogicalOperator() == null ? "AND" : request.getLogicalOperator().trim().toUpperCase(Locale.ROOT));
        QuestionCondition saved = questionConditionRepository.save(condition);
        QuestionConditionResponseDto response = new QuestionConditionResponseDto();
        BeanUtils.copyProperties(saved, response);
        response.setQuestionId(question.getId());
        response.setSourceQuestionId(sourceQuestion.getId());

        return response;
    }

    public void deleteQuestionCondition(Long conditionId) {
        QuestionCondition condition = questionConditionRepository
                .findByIdAndActiveTrue(conditionId).orElseThrow(() -> new QuestionHierarchyException("Active question condition not found"));
        condition.setActive(false);
        questionConditionRepository.save(condition);
    }

    public QuestionnaireLanguageResponseDto addQuestionnaireLanguage(Long questionnaireId, QuestionnaireLanguageRequestDto request) {
        Questionnaire questionnaire = questionnaireRepository.findById(questionnaireId).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found"));
        if (request.getLanguageCode() == null || request.getLanguageCode().isBlank()) {
            throw new QuestionHierarchyException("Language code is required");
        }
        request.setLanguageCode(request.getLanguageCode().trim().toLowerCase(Locale.ROOT));
        if (questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(questionnaireId, request.getLanguageCode())) {
            throw new QuestionHierarchyException("Language already configured for this questionnaire");
        }
        if (request.isDefaultLanguage()) {
            questionnaireLanguageRepository.findByQuestionnaire_IdAndDefaultLanguageTrue(questionnaireId)
                    .ifPresent(existingDefault -> {
                        existingDefault.setDefaultLanguage(false);
                        questionnaireLanguageRepository.save(existingDefault);
                    });
        }
        QuestionnaireLanguage language = new QuestionnaireLanguage();
        BeanUtils.copyProperties(request, language);
        language.setQuestionnaire(questionnaire);
        QuestionnaireLanguage savedLanguage = questionnaireLanguageRepository.save(language);
        QuestionnaireLanguageResponseDto response = new QuestionnaireLanguageResponseDto();
        BeanUtils.copyProperties(savedLanguage, response);
        response.setQuestionnaireId(questionnaireId);

        return response;
    }

    public List<QuestionnaireLanguageResponseDto> getQuestionnaireLanguages(Long questionnaireId) {
        if (!questionnaireRepository.existsById(questionnaireId)) {
            throw new QuestionnaireNotFoundException("Questionnaire not found");
        }
        return questionnaireLanguageRepository.findByQuestionnaire_Id(questionnaireId)
                .stream()
                .map(language -> {
                    QuestionnaireLanguageResponseDto response = new QuestionnaireLanguageResponseDto();
                    BeanUtils.copyProperties(language, response);
                    response.setQuestionnaireId(questionnaireId);
                    return response;
                }).toList();
    }


    public QuestionnaireLanguageResponseDto updateQuestionnaireLanguage(Long languageId, QuestionnaireLanguageRequestDto request) {
        QuestionnaireLanguage language = questionnaireLanguageRepository.findById(languageId).orElseThrow(() -> new QuestionHierarchyException("Questionnaire language not found"));
        if (request.getLanguageCode() == null || request.getLanguageCode().isBlank()) {
            throw new QuestionHierarchyException("Language code is required");
        }
        request.setLanguageCode(request.getLanguageCode().trim().toLowerCase(Locale.ROOT));
        if (!language.getLanguageCode().equalsIgnoreCase(request.getLanguageCode())
                && questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(
                language.getQuestionnaire().getId(), request.getLanguageCode())) {
            throw new QuestionHierarchyException("Language already configured for this questionnaire");
        }
        if (request.isDefaultLanguage()) {
            questionnaireLanguageRepository
                    .findByQuestionnaire_IdAndDefaultLanguageTrue(language.getQuestionnaire().getId())
                    .filter(existing -> !existing.getId().equals(languageId))
                    .ifPresent(existing -> {
                        existing.setDefaultLanguage(false);
                        questionnaireLanguageRepository.save(existing);
                    });
        }
        BeanUtils.copyProperties(request, language);
        QuestionnaireLanguage updatedLanguage = questionnaireLanguageRepository.save(language);
        QuestionnaireLanguageResponseDto response = new QuestionnaireLanguageResponseDto();
        BeanUtils.copyProperties(updatedLanguage, response);
        response.setQuestionnaireId(updatedLanguage.getQuestionnaire().getId());

        return response;
    }

    public void deleteQuestionnaireLanguage(Long languageId) {
        QuestionnaireLanguage language = questionnaireLanguageRepository.findById(languageId)
                .orElseThrow(() -> new QuestionHierarchyException("Questionnaire language not found"));
        if (language.isDefaultLanguage()) throw new QuestionHierarchyException("Default language cannot be deleted");
        questionnaireLanguageRepository.delete(language);
    }

    public QuestionTranslationResponseDto addQuestionTranslation(Long questionId, QuestionTranslationRequestDto request) {
        Question question = questionRepository.findById(questionId).orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        String languageCode = request.getLanguageCode().trim().toLowerCase(Locale.ROOT);
        if (!questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(question.getQuestionnaire().getId(), languageCode)) {
            throw new QuestionHierarchyException("Language is not configured for this questionnaire");
        }
        if (questionTranslationRepository.existsByQuestion_IdAndLanguageCode(questionId, languageCode)) {
            throw new QuestionHierarchyException("Translation already exists for this question and language");
        }
        if (request.getQuestionText() == null || request.getQuestionText().isBlank()) {
            throw new QuestionHierarchyException("Translated question text is required");
        }
        QuestionTranslation translation = new QuestionTranslation();
        BeanUtils.copyProperties(request, translation);
        translation.setLanguageCode(languageCode);
        translation.setQuestion(question);
        QuestionTranslation saved = questionTranslationRepository.save(translation);
        QuestionTranslationResponseDto response = new QuestionTranslationResponseDto();
        BeanUtils.copyProperties(saved, response);
        response.setQuestionId(questionId);

        return response;
    }

    public List<QuestionTranslationResponseDto> getQuestionTranslations(Long questionId) {
        if (!questionRepository.existsById(questionId)) {
            throw new QuestionNotFoundException("Question not found");
        }
        return questionTranslationRepository.findByQuestion_Id(questionId)
                .stream()
                .map(translation -> {
                    QuestionTranslationResponseDto response = new QuestionTranslationResponseDto();
                    BeanUtils.copyProperties(translation, response);
                    response.setQuestionId(questionId);
                    return response;
                }).toList();
    }

    public QuestionTranslationResponseDto updateQuestionTranslation(Long translationId, QuestionTranslationRequestDto request) {
        QuestionTranslation translation = questionTranslationRepository.findById(translationId)
                .orElseThrow(() -> new QuestionHierarchyException("Question translation not found"));

        String languageCode = request.getLanguageCode().trim().toLowerCase(Locale.ROOT);
        if (!translation.getLanguageCode().equalsIgnoreCase(languageCode)
                && questionTranslationRepository.existsByQuestion_IdAndLanguageCode(translation.getQuestion().getId(), languageCode)) {
            throw new QuestionHierarchyException("Translation already exists for this question and language");
        }
        if (!questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(translation.getQuestion().getQuestionnaire().getId(), languageCode)) {
            throw new QuestionHierarchyException("Language is not configured for this questionnaire");
        }
        if (request.getQuestionText() == null || request.getQuestionText().isBlank()) {
            throw new QuestionHierarchyException("Translated question text is required");
        }
        BeanUtils.copyProperties(request, translation);
        translation.setLanguageCode(languageCode);
        QuestionTranslation updated = questionTranslationRepository.save(translation);
        QuestionTranslationResponseDto response = new QuestionTranslationResponseDto();
        BeanUtils.copyProperties(updated, response);
        response.setQuestionId(updated.getQuestion().getId());

        return response;
    }

    public void deleteQuestionTranslation(Long translationId) {
        QuestionTranslation translation = questionTranslationRepository.findById(translationId)
                .orElseThrow(() -> new QuestionHierarchyException("Question translation not found"));
        questionTranslationRepository.delete(translation);
    }

    public OptionTranslationResponseDto addOptionTranslation(Long optionId, OptionTranslationRequestDto request) {
        QuestionOption option = questionOptionRepository.findById(optionId)
                .orElseThrow(() -> new QuestionOptionNotFoundException("Question option not found"));
        String languageCode = request.getLanguageCode().trim().toLowerCase(Locale.ROOT);
        if (request.getOptionLabel() == null || request.getOptionLabel().isBlank()) {
            throw new QuestionHierarchyException("Translated option label is required");
        }
        if (!questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(
                option.getQuestion().getQuestionnaire().getId(), languageCode)) {
            throw new QuestionHierarchyException("Language is not configured for this questionnaire");
        }
        if (optionTranslationRepository.existsByQuestionOption_IdAndLanguageCode(optionId, languageCode)) {
            throw new QuestionHierarchyException("Translation already exists for this option and language");
        }
        OptionTranslation translation = new OptionTranslation();
        BeanUtils.copyProperties(request, translation);
        translation.setLanguageCode(languageCode);
        translation.setQuestionOption(option);
        OptionTranslation saved = optionTranslationRepository.save(translation);
        OptionTranslationResponseDto response = new OptionTranslationResponseDto();
        BeanUtils.copyProperties(saved, response);
        response.setOptionId(optionId);

        return response;
    }

    public List<OptionTranslationResponseDto> getOptionTranslations(Long optionId) {
        if (!questionOptionRepository.existsById(optionId)) {
            throw new QuestionOptionNotFoundException("Question option not found");
        }
        return optionTranslationRepository.findByQuestionOption_Id(optionId)
                .stream().map(translation -> {
                    OptionTranslationResponseDto response = new OptionTranslationResponseDto();
                    BeanUtils.copyProperties(translation, response);
                    response.setOptionId(optionId);
                    return response;
                }).toList();
    }

    public OptionTranslationResponseDto updateOptionTranslation(Long translationId, OptionTranslationRequestDto request) {
        OptionTranslation translation = optionTranslationRepository.findById(translationId)
                .orElseThrow(() -> new QuestionHierarchyException("Option translation not found"));
        String languageCode = request.getLanguageCode().trim().toLowerCase(Locale.ROOT);
        if (request.getOptionLabel() == null || request.getOptionLabel().isBlank()) {
            throw new QuestionHierarchyException("Translated option label is required");
        }
        if (!translation.getLanguageCode().equalsIgnoreCase(languageCode)
                && optionTranslationRepository.existsByQuestionOption_IdAndLanguageCode(translation.getQuestionOption().getId(), languageCode)) {
            throw new QuestionHierarchyException("Translation already exists for this option and language");
        }
        if (!questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(
                translation.getQuestionOption().getQuestion().getQuestionnaire().getId(), languageCode)) {
            throw new QuestionHierarchyException("Language is not configured for this questionnaire");
        }
        BeanUtils.copyProperties(request, translation);
        translation.setLanguageCode(languageCode);
        OptionTranslation updated = optionTranslationRepository.save(translation);
        OptionTranslationResponseDto response = new OptionTranslationResponseDto();
        BeanUtils.copyProperties(updated, response);
        response.setOptionId(updated.getQuestionOption().getId());
        return response;
    }

    public void deleteOptionTranslation(Long translationId) {
        OptionTranslation translation = optionTranslationRepository.findById(translationId)
                .orElseThrow(() -> new QuestionHierarchyException("Option translation not found"));
        optionTranslationRepository.delete(translation);
    }

    public List<QuestionResponseDto> getQuestionsByQuestionnaireAndLanguage(Long questionnaireId, String languageCode) {
        if (!questionnaireRepository.existsById(questionnaireId)) {
            throw new QuestionnaireNotFoundException("Questionnaire not found");
        }
        if (languageCode == null || languageCode.isBlank()) {
            throw new QuestionHierarchyException("Language code is required");
        }
        String normalizedLanguage = languageCode.trim().toLowerCase(Locale.ROOT);
        if (!questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(questionnaireId, normalizedLanguage)) {
            throw new QuestionHierarchyException("Language is not configured for this questionnaire");
        }
        return questionRepository.findByQuestionnaire_IdOrderByDisplayOrderAsc(questionnaireId).stream().map(question -> {
            QuestionResponseDto response = new QuestionResponseDto();
            BeanUtils.copyProperties(question, response);
            response.setQuestionnaireId(questionnaireId);
            response.setSectionId(question.getSection() != null ? question.getSection().getId() : null);
            response.setParentQuestionId(question.getParentQuestion() != null ? question.getParentQuestion().getId() : null);
            questionTranslationRepository.findByQuestion_IdAndLanguageCode(question.getId(), normalizedLanguage)
                    .ifPresent(translation -> {
                        response.setQuestionText(translation.getQuestionText());
                        if (translation.getHelperText() != null) {
                            response.setHelperText(translation.getHelperText());
                        }
                        if (translation.getPlaceholder() != null) {
                            response.setPlaceholder(translation.getPlaceholder());
                        }
                    });
            return response;
        }).toList();
    }

}