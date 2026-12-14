package com.masterservice.feedback.service;

import com.masterservice.feedback.dto.QuestionOptionRequestDto;
import com.masterservice.feedback.dto.QuestionOptionResponseDto;
import com.masterservice.feedback.dto.QuestionRequestDto;
import com.masterservice.feedback.dto.QuestionResponseDto;
import com.masterservice.feedback.dto.QuestionnaireRequestDto;
import com.masterservice.feedback.dto.QuestionnaireResponseDto;
import com.masterservice.feedback.entity.Question;
import com.masterservice.feedback.entity.QuestionOption;
import com.masterservice.feedback.entity.QuestionSection;
import com.masterservice.feedback.entity.Questionnaire;
import com.masterservice.feedback.exception.QuestionHierarchyException;
import com.masterservice.feedback.exception.QuestionNotFoundException;
import com.masterservice.feedback.exception.QuestionOptionNotFoundException;
import com.masterservice.feedback.exception.QuestionnaireCodeAlreadyExistsException;
import com.masterservice.feedback.exception.QuestionnaireNotFoundException;
import com.masterservice.feedback.exception.SectionNotFoundException;
import com.masterservice.feedback.repository.QuestionOptionRepository;
import com.masterservice.feedback.repository.QuestionRepository;
import com.masterservice.feedback.repository.QuestionSectionRepository;
import com.masterservice.feedback.repository.QuestionnaireRepository;
import com.masterservice.feedback.util.FeedbackUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminFeedbackService {

    private final QuestionnaireRepository questionnaireRepository;
    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final QuestionSectionRepository questionSectionRepository;
    private final FeedbackUtil feedbackUtil;

    public QuestionnaireResponseDto createQuestionnaire(QuestionnaireRequestDto request) {
        if (questionnaireRepository.existsByQuestionnaireCode(request.getQuestionnaireCode())) {
            throw new QuestionnaireCodeAlreadyExistsException("Questionnaire code already exists: " + request.getQuestionnaireCode());
        }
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
            if (!section.getQuestionnaire().getId().equals(questionnaire.getId())) {throw new QuestionHierarchyException("Section must belong to the same questionnaire");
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
}