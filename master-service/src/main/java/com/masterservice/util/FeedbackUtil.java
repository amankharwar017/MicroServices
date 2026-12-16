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
                    condition.getConditionOperator()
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

        Set<Long> visibleQuestionIds = new HashSet<>();

        Map<Long, List<QuestionCondition>> conditionsByQuestion =
                new HashMap<>();

        for (QuestionCondition condition : conditions) {
            if (condition.isActive()) {
                Long questionId = condition.getQuestion().getId();

                conditionsByQuestion
                        .computeIfAbsent(questionId, key -> new ArrayList<>())
                        .add(condition);
            }
        }

        for (Question question : questions) {
            if (question.isActive() && question.getParentQuestion() == null) {
                visibleQuestionIds.add(question.getId());

                addVisibleChildren(
                        question,
                        questions,
                        conditionsByQuestion,
                        answers,
                        visibleQuestionIds
                );
            }
        }

        return visibleQuestionIds;
    }


    private void addVisibleChildren(
            Question parent,
            List<Question> questions,
            Map<Long, List<QuestionCondition>> conditionsByQuestion,
            Map<Long, String> answers,
            Set<Long> visibleQuestionIds) {

        for (Question child : questions) {

            if (child.getParentQuestion() == null
                    || !child.getParentQuestion().getId().equals(parent.getId())
                    || !child.isActive()) {
                continue;
            }

            List<QuestionCondition> childConditions =
                    conditionsByQuestion.get(child.getId());

            boolean shouldShow = true;

            if (childConditions != null && !childConditions.isEmpty()) {

                Map<Long, String> visibleAnswers = new HashMap<>();

                if (answers != null) {
                    for (QuestionCondition condition : childConditions) {

                        Long sourceQuestionId =
                                condition.getSourceQuestion().getId();

                        if (visibleQuestionIds.contains(sourceQuestionId)
                                && answers.containsKey(sourceQuestionId)) {

                            visibleAnswers.put(
                                    sourceQuestionId,
                                    answers.get(sourceQuestionId)
                            );
                        }
                    }
                }

                shouldShow = evaluateQuestionConditions(
                        childConditions,
                        visibleAnswers
                );
            }

            if (shouldShow) {

                visibleQuestionIds.add(child.getId());

                addVisibleChildren(
                        child,
                        questions,
                        conditionsByQuestion,
                        answers,
                        visibleQuestionIds
                );
            }
        }
    }




    private boolean evaluateSingleCondition(
            String actualAnswer,
            String expectedValue,
            String conditionOperator) {

        if (actualAnswer == null
                || expectedValue == null
                || conditionOperator == null) {
            return false;
        }

        String actual = actualAnswer.trim();
        String expected = expectedValue.trim();
        String operator = conditionOperator.trim()
                .toUpperCase(Locale.ROOT);

        if (actual.isEmpty() || expected.isEmpty()) {
            return false;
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
                    actual.toLowerCase(Locale.ROOT)
                            .contains(expected.toLowerCase(Locale.ROOT)) == false;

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