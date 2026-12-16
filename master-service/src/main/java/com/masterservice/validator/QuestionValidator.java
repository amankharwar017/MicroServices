package com.masterservice.validator;

import com.masterservice.dto.QuestionConditionRequestDto;
import com.masterservice.dto.QuestionRequestDto;
import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionOption;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.repository.QuestionOptionRepository;
import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.Set;

@Component
public class QuestionValidator {

    private static final Set<String> SUPPORTED_QUESTION_TYPES = Set.of(
            "DROPDOWN", "RADIO", "CHECKBOX", "TEXT", "TEXTAREA",
            "EMOJI_RATING", "STAR_RATING", "YES_NO", "DATE", "TIME", "NUMBER"
    );

    private static final Set<String> OPTION_SUPPORTED_TYPES = Set.of(
            "DROPDOWN", "RADIO", "CHECKBOX", "EMOJI_RATING", "YES_NO"
    );

    private static final Set<String> CONDITION_OPERATORS = Set.of(
            "EQUALS",
            "NOT_EQUALS",
            "CONTAINS",
            "NOT_CONTAINS"
    );

    private final QuestionOptionRepository questionOptionRepository;

    public QuestionValidator(QuestionOptionRepository questionOptionRepository) {
        this.questionOptionRepository = questionOptionRepository;
    }

    public String validateQuestionType(String questionType) {

        if (questionType == null || questionType.isBlank()) {
            throw new QuestionHierarchyException("Question type is required");
        }

        String normalizedType = questionType.trim().toUpperCase(Locale.ROOT);

        if (!SUPPORTED_QUESTION_TYPES.contains(normalizedType)) {
            throw new QuestionHierarchyException("Invalid question type: " + questionType);
        }

        return normalizedType;
    }

    public void validateOptionSupport(String questionType) {

        if (!OPTION_SUPPORTED_TYPES.contains(
                questionType.trim().toUpperCase(Locale.ROOT))) {

            throw new QuestionHierarchyException(
                    "Options are not supported for question type: " + questionType
            );
        }
    }

    public void validateQuestionTypeChange(Question question, String updatedType) {

        if (!OPTION_SUPPORTED_TYPES.contains(updatedType)) {

            boolean hasActiveOptions = questionOptionRepository
                    .findByQuestion_IdOrderByDisplayOrderAsc(question.getId())
                    .stream()
                    .anyMatch(QuestionOption::isActive);

            if (hasActiveOptions) {
                throw new QuestionHierarchyException(
                        "Remove existing active options before changing to this question type"
                );
            }
        }
    }

    public void validateQuestionConfiguration(QuestionRequestDto request) {

        String questionType = request.getQuestionType();

        Integer minSelection = request.getMinSelection();
        Integer maxSelection = request.getMaxSelection();

        if (!"CHECKBOX".equals(questionType)
                && (minSelection != null || maxSelection != null)) {

            throw new QuestionHierarchyException(
                    "Min and max selection are only supported for CHECKBOX questions"
            );
        }

        if (minSelection != null && minSelection < 0) {
            throw new QuestionHierarchyException(
                    "Minimum selection cannot be negative"
            );
        }

        if (maxSelection != null && maxSelection < 1) {
            throw new QuestionHierarchyException(
                    "Maximum selection must be greater than zero"
            );
        }

        if (minSelection != null && maxSelection != null
                && minSelection > maxSelection) {

            throw new QuestionHierarchyException(
                    "Minimum selection cannot be greater than maximum selection"
            );
        }

        if (request.getValidationConfig() != null
                && request.getValidationConfig().isBlank()) {

            throw new QuestionHierarchyException(
                    "Validation configuration cannot be blank"
            );
        }
    }

    public void validateQuestionCondition(QuestionConditionRequestDto request) {

        if (request.getQuestionId() == null || request.getSourceQuestionId() == null) {
            throw new QuestionHierarchyException(
                    "Question ID and source question ID are required"
            );
        }

        if (request.getConditionOperator() == null
                || !CONDITION_OPERATORS.contains(
                request.getConditionOperator().trim().toUpperCase(Locale.ROOT))) {
            throw new QuestionHierarchyException("Invalid condition operator");
        }

        if (request.getConditionValue() == null || request.getConditionValue().isBlank()) {
            throw new QuestionHierarchyException("Condition value is required");
        }

        if (request.getLogicalOperator() != null
                && !Set.of("AND", "OR").contains(
                request.getLogicalOperator().trim().toUpperCase(Locale.ROOT))) {
            throw new QuestionHierarchyException("Logical operator must be AND or OR");
        }
    }
}