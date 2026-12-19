package com.masterservice.validator;

import com.masterservice.dto.LanguageConfig;
import com.masterservice.dto.QuestionConditionRequestDto;
import com.masterservice.dto.QuestionRequestDto;
import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionOption;
import com.masterservice.entity.Questionnaire;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.exception.QuestionnaireNotFoundException;
import com.masterservice.repository.QuestionOptionRepository;
import com.masterservice.repository.QuestionnaireRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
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

    private static final Set<String> SUPPORTED_LANGUAGE_CODES = Set.of(Locale.getISOLanguages());

    private final QuestionOptionRepository questionOptionRepository;
    private final QuestionnaireRepository questionnaireRepository;

    public QuestionValidator(QuestionOptionRepository questionOptionRepository,
                             QuestionnaireRepository questionnaireRepository) {
        this.questionOptionRepository = questionOptionRepository;
        this.questionnaireRepository = questionnaireRepository;
    }

    public List<LanguageConfig> validateAndNormalizeLanguages(List<LanguageConfig> languages) {
        if (languages == null || languages.isEmpty()) {
            return new ArrayList<>();
        }
        Set<String> seenCodes = new HashSet<>();
        int defaultCount = 0;
        List<LanguageConfig> normalized = new ArrayList<>();

        for (LanguageConfig lang : languages) {
            if (lang == null) {
                throw new QuestionHierarchyException("Language configuration entry cannot be null");
            }
            if (lang.getLanguageCode() == null || lang.getLanguageCode().isBlank()) {
                throw new QuestionHierarchyException("Language code is required");
            }
            if (lang.getLanguageName() == null || lang.getLanguageName().isBlank()) {
                throw new QuestionHierarchyException("Language name is required");
            }
            String code = lang.getLanguageCode().trim().toLowerCase(Locale.ROOT);
            if (!SUPPORTED_LANGUAGE_CODES.contains(code)) {
                throw new QuestionHierarchyException("Unsupported language code: " + lang.getLanguageCode());
            }
            if (!seenCodes.add(code)) {
                throw new QuestionHierarchyException("Duplicate language code: " + code);
            }
            if (lang.isDefaultLanguage()) {
                defaultCount++;
            }
            normalized.add(new LanguageConfig(
                    code,
                    lang.getLanguageName().trim(),
                    lang.isDefaultLanguage(),
                    lang.getInstructions(),
                    lang.getWelcomeMessage(),
                    lang.getSubmitSuccessMessage()
            ));
        }

        if (defaultCount != 1) {
            throw new QuestionHierarchyException("Exactly one default language must be configured");
        }
        return normalized;
    }

    public boolean isLanguageConfigured(Long questionnaireId, String languageCode) {
        if (languageCode == null || languageCode.isBlank()) {
            return false;
        }
        String normalizedCode = languageCode.trim().toLowerCase(Locale.ROOT);
        Questionnaire questionnaire = questionnaireRepository.findById(questionnaireId)
                .orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + questionnaireId));
        if (questionnaire.getLanguages() == null) {
            return false;
        }
        return questionnaire.getLanguages().stream()
                .anyMatch(lang -> normalizedCode.equalsIgnoreCase(lang.getLanguageCode()));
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
        if (!OPTION_SUPPORTED_TYPES.contains(questionType.trim().toUpperCase(Locale.ROOT))) {
            throw new QuestionHierarchyException("Options are not supported for question type: " + questionType);
        }
    }

    public void validateQuestionTypeChange(Question question, String updatedType) {
        if (!OPTION_SUPPORTED_TYPES.contains(updatedType)) {
            boolean hasActiveOptions = questionOptionRepository
                    .findByQuestion_IdOrderByDisplayOrderAsc(question.getId())
                    .stream().anyMatch(QuestionOption::isActive);
            if (hasActiveOptions) {
                throw new QuestionHierarchyException("Remove existing active options before changing to this question type");
            }
        }
    }

    public void validateQuestionConfiguration(QuestionRequestDto request) {
        String questionType = request.getQuestionType();
        Integer minSelection = request.getMinSelection();
        Integer maxSelection = request.getMaxSelection();
        if (!"CHECKBOX".equals(questionType) && (minSelection != null || maxSelection != null)) {
            throw new QuestionHierarchyException("Min and max selection are only supported for CHECKBOX questions"
            );
        }
        if (minSelection != null && minSelection < 0) {
            throw new QuestionHierarchyException("Minimum selection cannot be negative");
        }
        if (maxSelection != null && maxSelection < 1) {
            throw new QuestionHierarchyException("Maximum selection must be greater than zero");
        }
        if (minSelection != null && maxSelection != null && minSelection > maxSelection) {
            throw new QuestionHierarchyException("Minimum selection cannot be greater than maximum selection");
        }
        if (request.getValidationConfig() != null && request.getValidationConfig().isBlank()) {
            throw new QuestionHierarchyException("Validation configuration cannot be blank");
        }
    }

    public void validateQuestionCondition(QuestionConditionRequestDto request) {
        if (request.getQuestionId() == null || request.getSourceQuestionId() == null) {
            throw new QuestionHierarchyException("Question ID and source question ID are required");
        }
        if (request.getConditionOperator() == null || !CONDITION_OPERATORS.contains(request.getConditionOperator().trim().toUpperCase(Locale.ROOT))) {
            throw new QuestionHierarchyException("Invalid condition operator");
        }
        if (request.getConditionValue() == null || request.getConditionValue().isBlank()) {
            throw new QuestionHierarchyException("Condition value is required");
        }
        if (request.getLogicalOperator() != null && !Set.of("AND", "OR").contains(request.getLogicalOperator().trim().toUpperCase(Locale.ROOT))) {
            throw new QuestionHierarchyException("Logical operator must be AND or OR");
        }
    }


    public void validateConditionValue(Question sourceQuestion, String conditionOperator, String conditionValue) {
        if (sourceQuestion == null
                || sourceQuestion.getQuestionType() == null
                || conditionOperator == null
                || conditionValue == null
                || conditionValue.isBlank()) {
            throw new QuestionHierarchyException("Invalid condition configuration");
        }
        String type = sourceQuestion.getQuestionType().trim().toUpperCase(Locale.ROOT);
        String operator = conditionOperator.trim().toUpperCase(Locale.ROOT);
        String value = conditionValue.trim();
        if (!CONDITION_OPERATORS.contains(operator)) {
            throw new QuestionHierarchyException("Unsupported condition operator: " + operator);
        }
        boolean textType = type.equals("TEXT") || type.equals("TEXTAREA");
        boolean checkboxType = type.equals("CHECKBOX");
        if (checkboxType && !operator.equals("CONTAINS") && !operator.equals("NOT_CONTAINS")) {
            throw new QuestionHierarchyException("CHECKBOX questions support only CONTAINS and NOT_CONTAINS");
        }
        if ((operator.equals("CONTAINS") || operator.equals("NOT_CONTAINS")) && !textType && !checkboxType) {
            throw new QuestionHierarchyException("CONTAINS and NOT_CONTAINS are supported only for TEXT, TEXTAREA and CHECKBOX questions");
        }
        try {
            switch (type) {
                case "DATE":
                    LocalDate.parse(value);
                    break;
                case "TIME":
                    LocalTime.parse(value);
                    break;
                case "NUMBER":
                case "STAR_RATING":
                    BigDecimal number = new BigDecimal(value);
                    if (number.compareTo(BigDecimal.ZERO) < 0) {
                        throw new QuestionHierarchyException("Condition value cannot be negative");
                    }
                    if (type.equals("STAR_RATING") && number.stripTrailingZeros().scale() > 0) {
                        throw new QuestionHierarchyException("Star rating condition value must be a whole number");
                    }
                    break;
                case "DROPDOWN":
                case "RADIO":
                case "EMOJI_RATING":
                case "CHECKBOX":
                    boolean optionExists = questionOptionRepository
                            .findByQuestion_IdOrderByDisplayOrderAsc(sourceQuestion.getId())
                            .stream()
                            .filter(QuestionOption::isActive)
                            .anyMatch(option -> option.getOptionValue().equalsIgnoreCase(value));

                    if (!optionExists) {
                        throw new QuestionHierarchyException("Condition value must match an existing question option");
                    }
                    break;

                case "YES_NO":
                    if (!value.equalsIgnoreCase("YES") && !value.equalsIgnoreCase("NO")) {
                        throw new QuestionHierarchyException("YES_NO condition value must be YES or NO");
                    }
                    break;

                case "TEXT":
                case "TEXTAREA":
                    break;

                default:
                    throw new QuestionHierarchyException("Unsupported question type for conditions: " + type);
            }
        } catch (DateTimeParseException | NumberFormatException ex) {
            throw new QuestionHierarchyException("Invalid condition value for question type: " + type);
        }
    }


    public void validateCircularDependency(boolean circularDependency) {
        if (circularDependency) {
            throw new QuestionHierarchyException("Circular question dependency is not allowed");
        }
    }


}