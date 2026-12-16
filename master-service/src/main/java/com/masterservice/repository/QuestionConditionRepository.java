package com.masterservice.repository;

import com.masterservice.entity.QuestionCondition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuestionConditionRepository extends JpaRepository<QuestionCondition, Long> {

    List<QuestionCondition> findByQuestion_IdAndActiveTrue(Long questionId);

    boolean existsByQuestion_IdAndSourceQuestion_IdAndConditionOperatorAndConditionValueAndActiveTrue(
            Long questionId, Long sourceQuestionId,
            String conditionOperator, String conditionValue);

    Optional<QuestionCondition> findByIdAndActiveTrue(Long id);

    boolean existsByQuestion_IdAndSourceQuestion_IdAndConditionOperatorAndConditionValueAndIdNotAndActiveTrue(
            Long questionId, Long sourceQuestionId, String conditionOperator, String conditionValue, Long id);

    List<QuestionCondition> findByQuestion_Questionnaire_IdAndActiveTrueOrderByIdAsc(Long questionnaireId);

}