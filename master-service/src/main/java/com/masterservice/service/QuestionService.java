package com.masterservice.service;

import com.masterservice.dto.QuestionOrderRequestDto;
import com.masterservice.dto.QuestionRequestDto;
import com.masterservice.dto.QuestionResponseDto;
import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionSection;
import com.masterservice.entity.Questionnaire;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.exception.QuestionNotFoundException;
import com.masterservice.exception.QuestionnaireNotFoundException;
import com.masterservice.exception.SectionNotFoundException;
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

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional
public class QuestionService {

    private final QuestionnaireRepository questionnaireRepository;
    private final QuestionRepository questionRepository;
    private final QuestionSectionRepository questionSectionRepository;
    private final QuestionnaireLanguageRepository questionnaireLanguageRepository;
    private final QuestionTranslationRepository questionTranslationRepository;
    private final FeedbackUtil feedbackUtil;
    private final QuestionValidator questionValidator;

    public QuestionResponseDto createQuestion(QuestionRequestDto request) {
        Questionnaire questionnaire = questionnaireRepository.findById(request.getQuestionnaireId())
                .orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found"));
        request.setQuestionType(questionValidator.validateQuestionType(request.getQuestionType()));
        questionValidator.validateQuestionConfiguration(request);
        Question question = new Question();
        BeanUtils.copyProperties(request, question);
        question.setQuestionnaire(questionnaire);
        if (request.getSectionId() != null) {
            QuestionSection section = questionSectionRepository.findById(request.getSectionId())
                    .orElseThrow(() -> new SectionNotFoundException("Section not found"));
            if (!section.getQuestionnaire().getId().equals(questionnaire.getId())) {
                throw new QuestionHierarchyException("Section must belong to the same questionnaire");
            }
            question.setSection(section);
        }
        if (request.getParentQuestionId() != null) {
            Question parent = questionRepository.findById(request.getParentQuestionId())
                    .orElseThrow(() -> new QuestionNotFoundException("Parent question not found"));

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
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        String updatedType = questionValidator.validateQuestionType(request.getQuestionType());
        questionValidator.validateQuestionTypeChange(question, updatedType);
        request.setQuestionType(updatedType);
        questionValidator.validateQuestionConfiguration(request);
        Questionnaire questionnaire = questionnaireRepository.findById(request.getQuestionnaireId())
                .orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found"));
        List<Question> descendants = feedbackUtil.getDescendants(id);
        if (!question.getQuestionnaire().getId().equals(questionnaire.getId()) && !descendants.isEmpty()) {
            throw new QuestionHierarchyException("Cannot move question to another questionnaire because it has child questions");
        }
        Question parent = null;
        if (request.getParentQuestionId() != null) {
            parent = questionRepository.findById(request.getParentQuestionId())
                    .orElseThrow(() -> new QuestionNotFoundException("Parent question not found"));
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
            section = questionSectionRepository.findById(request.getSectionId())
                    .orElseThrow(() -> new SectionNotFoundException("Section not found"));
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

    public void deleteQuestion(Long id) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        question.setActive(false);
        questionRepository.save(question);
        List<Question> descendants = feedbackUtil.getDescendants(id);
        for (Question child : descendants) {
            child.setActive(false);
        }
        questionRepository.saveAll(descendants);
    }

    public void reorderQuestions(Long questionnaireId, List<QuestionOrderRequestDto> requests) {
        if (!questionnaireRepository.existsById(questionnaireId)) {
            throw new QuestionnaireNotFoundException("Questionnaire not found");
        }
        List<Question> questions = requests.stream().map(request -> {
            Question question = questionRepository.findById(request.getQuestionId())
                    .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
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
