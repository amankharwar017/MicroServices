package com.masterservice.util;

import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionCondition;
import com.masterservice.repository.QuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class FeedbackUtil {

    private final QuestionRepository questionRepository;

    public List<Question> getDescendants(Long questionId) {
        List<Question> descendants = new ArrayList<>();
        List<Question> children = questionRepository.findByParentQuestion_IdOrderByDisplayOrderAsc(questionId);
        for (Question child : children) {
            descendants.add(child);
            descendants.addAll(getDescendants(child.getId()));
        }
        return descendants;
    }

    public int getSubtreeHeight(Long questionId) {
        List<Question> children = questionRepository.findByParentQuestion_IdOrderByDisplayOrderAsc(questionId);
        if (children.isEmpty()) return 0;
        int maxHeight = 0;
        for (Question child : children) {
            maxHeight = Math.max(maxHeight, getSubtreeHeight(child.getId()) + 1);
        }
        return maxHeight;
    }

    public void updateChildLevels(Question parent) {
        List<Question> children = questionRepository.findByParentQuestion_IdOrderByDisplayOrderAsc(parent.getId());
        for (Question child : children) {
            child.setQuestionLevel(parent.getQuestionLevel() + 1);
            questionRepository.save(child);
            updateChildLevels(child);
        }
    }

    public boolean evaluateQuestionConditions(
            List<QuestionCondition> conditions,
            Map<Long, String> answers) {

        if (conditions == null || conditions.isEmpty()) {
            return true;
        }

        boolean result = false;
        boolean firstCondition = true;

        for (QuestionCondition condition : conditions) {

            if (condition == null || !condition.isActive()) {
                continue;
            }

            Long sourceQuestionId = condition.getSourceQuestion().getId();

            String actualAnswer = answers == null
                    ? null
                    : answers.get(sourceQuestionId);

            boolean conditionResult = evaluateSingleCondition(
                    actualAnswer,
                    condition.getConditionValue(),
                    condition.getConditionOperator(),
                    condition.getSourceQuestion().getQuestionType()
            );

            if (firstCondition) {
                result = conditionResult;
                firstCondition = false;
                continue;
            }

            String logicalOperator = condition.getLogicalOperator() == null
                    ? "AND"
                    : condition.getLogicalOperator().trim()
                    .toUpperCase(Locale.ROOT);

            switch (logicalOperator) {
                case "AND" -> result = result && conditionResult;
                case "OR" -> result = result || conditionResult;
                default -> throw new IllegalArgumentException(
                        "Unsupported logical operator: " + logicalOperator);
            }
        }

        return firstCondition || result;
    }


    public Set<Long> getVisibleQuestionIds(
            List<Question> questions,
            List<QuestionCondition> conditions,
            Map<Long, String> answers) {

        Map<Long, Question> questionsById = new HashMap<>();
        Map<Long, List<QuestionCondition>> conditionsByQuestion = new HashMap<>();

        for (Question question : questions) {
            questionsById.put(question.getId(), question);
        }

        if (conditions != null) {
            for (QuestionCondition condition : conditions) {
                if (condition == null || !condition.isActive()) {
                    continue;
                }

                Long questionId = condition.getQuestion().getId();

                conditionsByQuestion
                        .computeIfAbsent(questionId, key -> new ArrayList<>())
                        .add(condition);
            }
        }

        Map<Long, Boolean> visibilityCache = new HashMap<>();
        Set<Long> evaluating = new HashSet<>();
        Set<Long> visibleQuestionIds = new HashSet<>();

        for (Question question : questions) {
            if (isQuestionVisible(
                    question.getId(),
                    questionsById,
                    conditionsByQuestion,
                    answers,
                    visibilityCache,
                    evaluating)) {

                visibleQuestionIds.add(question.getId());
            }
        }

        return visibleQuestionIds;
    }

    private boolean isQuestionVisible(
            Long questionId,
            Map<Long, Question> questionsById,
            Map<Long, List<QuestionCondition>> conditionsByQuestion,
            Map<Long, String> answers,
            Map<Long, Boolean> visibilityCache,
            Set<Long> evaluating) {

        if (visibilityCache.containsKey(questionId)) {
            return visibilityCache.get(questionId);
        }

        // Prevent circular evaluation
        if (!evaluating.add(questionId)) {
            return false;
        }

        Question question = questionsById.get(questionId);

        if (question == null || !question.isActive()) {
            evaluating.remove(questionId);
            visibilityCache.put(questionId, false);
            return false;
        }

        // Parent question must be visible
        if (question.getParentQuestion() != null) {
            Long parentId = question.getParentQuestion().getId();

            if (!isQuestionVisible(
                    parentId,
                    questionsById,
                    conditionsByQuestion,
                    answers,
                    visibilityCache,
                    evaluating)) {

                evaluating.remove(questionId);
                visibilityCache.put(questionId, false);
                return false;
            }
        }

        List<QuestionCondition> questionConditions =
                conditionsByQuestion.get(questionId);

        // No conditions means visible
        if (questionConditions == null || questionConditions.isEmpty()) {
            evaluating.remove(questionId);
            visibilityCache.put(questionId, true);
            return true;
        }

        Map<Long, String> validAnswers = new HashMap<>();

        for (QuestionCondition condition : questionConditions) {
            Long sourceQuestionId = condition.getSourceQuestion().getId();

            boolean sourceVisible = isQuestionVisible(
                    sourceQuestionId,
                    questionsById,
                    conditionsByQuestion,
                    answers,
                    visibilityCache,
                    evaluating);

            if (sourceVisible && answers != null
                    && answers.containsKey(sourceQuestionId)) {

                validAnswers.put(
                        sourceQuestionId,
                        answers.get(sourceQuestionId)
                );
            }
        }

        boolean visible = evaluateQuestionConditions(
                questionConditions,
                validAnswers
        );

        evaluating.remove(questionId);
        visibilityCache.put(questionId, visible);

        return visible;
    }





    private boolean evaluateSingleCondition(
            String actualAnswer,
            String expectedValue,
            String conditionOperator,
            String questionType) {

        if (actualAnswer == null
                || expectedValue == null
                || conditionOperator == null
                || questionType == null) {
            return false;
        }

        String actual = actualAnswer.trim();
        String expected = expectedValue.trim();

        String operator = conditionOperator.trim()
                .toUpperCase(Locale.ROOT);

        String type = questionType.trim()
                .toUpperCase(Locale.ROOT);

        if (actual.isEmpty() || expected.isEmpty()) {
            return false;
        }

        if ("CHECKBOX".equals(type)) {

            boolean selected = java.util.Arrays.stream(actual.split("\\|"))
                    .map(String::trim)
                    .anyMatch(value -> value.equalsIgnoreCase(expected));

            return switch (operator) {
                case "EQUALS", "CONTAINS" -> selected;
                case "NOT_EQUALS", "NOT_CONTAINS" -> !selected;
                default -> false;
            };
        }

        return switch (operator) {
            case "EQUALS" ->
                    actual.equalsIgnoreCase(expected);

            case "NOT_EQUALS" ->
                    !actual.equalsIgnoreCase(expected);

            case "CONTAINS" ->
                    actual.toLowerCase(Locale.ROOT)
                            .contains(expected.toLowerCase(Locale.ROOT));

            case "NOT_CONTAINS" ->
                    !actual.toLowerCase(Locale.ROOT)
                            .contains(expected.toLowerCase(Locale.ROOT));

            default -> false;
        };
    }


    public boolean wouldCreateCircularDependency(List<QuestionCondition> conditions, Long sourceQuestionId, Long dependentQuestionId, Long excludeConditionId) {
        Map<Long, List<Long>> dependencyGraph = new HashMap<>();
        for (QuestionCondition condition : conditions) {
            if (!condition.isActive()) continue;
            if (excludeConditionId != null && excludeConditionId.equals(condition.getId())) continue;
            Long sourceId = condition.getSourceQuestion().getId();
            Long dependentId = condition.getQuestion().getId();
            dependencyGraph.computeIfAbsent(sourceId, key -> new ArrayList<>()).add(dependentId);
        }
        Set<Long> visited = new HashSet<>();
        return hasDependencyPath(dependentQuestionId, sourceQuestionId, dependencyGraph, visited);
    }

    private boolean hasDependencyPath(Long currentQuestionId, Long targetQuestionId, Map<Long, List<Long>> dependencyGraph, Set<Long> visited) {
        if (currentQuestionId.equals(targetQuestionId)) return true;
        if (!visited.add(currentQuestionId)) return false;
        for (Long dependentId : dependencyGraph.getOrDefault(currentQuestionId, List.of())) {
            if (hasDependencyPath(dependentId, targetQuestionId, dependencyGraph, visited)) return true;
        }
        return false;
    }



}