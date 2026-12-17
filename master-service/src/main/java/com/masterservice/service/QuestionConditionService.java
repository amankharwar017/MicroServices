package com.masterservice.service;

import com.masterservice.dto.QuestionConditionRequestDto;
import com.masterservice.dto.QuestionConditionResponseDto;
import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionCondition;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.exception.QuestionNotFoundException;
import com.masterservice.repository.QuestionConditionRepository;
import com.masterservice.repository.QuestionRepository;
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
public class QuestionConditionService {

    private final QuestionRepository questionRepository;
    private final QuestionConditionRepository questionConditionRepository;
    private final FeedbackUtil feedbackUtil;
    private final QuestionValidator questionValidator;

    public QuestionConditionResponseDto createQuestionCondition(QuestionConditionRequestDto request) {
        questionValidator.validateQuestionCondition(request);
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
        boolean circularDependency = feedbackUtil.wouldCreateCircularDependency(
                questionConditionRepository.findAll(), sourceQuestion.getId(), question.getId(), null);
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
                .findByIdAndActiveTrue(conditionId)
                .orElseThrow(() -> new QuestionHierarchyException("Active question condition not found"));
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
        boolean circularDependency = feedbackUtil.wouldCreateCircularDependency(
                questionConditionRepository.findAll(), sourceQuestion.getId(), question.getId(), conditionId);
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
        condition.setLogicalOperator(request.getLogicalOperator() == null
                ? "AND" : request.getLogicalOperator().trim().toUpperCase(Locale.ROOT));
        QuestionCondition saved = questionConditionRepository.save(condition);
        QuestionConditionResponseDto response = new QuestionConditionResponseDto();
        BeanUtils.copyProperties(saved, response);
        response.setQuestionId(question.getId());
        response.setSourceQuestionId(sourceQuestion.getId());

        return response;
    }

    public void deleteQuestionCondition(Long conditionId) {
        QuestionCondition condition = questionConditionRepository
                .findByIdAndActiveTrue(conditionId)
                .orElseThrow(() -> new QuestionHierarchyException("Active question condition not found"));
        condition.setActive(false);
        questionConditionRepository.save(condition);
    }
}
