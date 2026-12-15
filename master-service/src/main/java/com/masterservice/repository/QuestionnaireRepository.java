package com.masterservice.repository;


import com.masterservice.entity.Question;
import com.masterservice.entity.Questionnaire;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionnaireRepository extends JpaRepository<Questionnaire,Long> {

    boolean existsByQuestionnaireCode(String questionnaireCode);

    boolean existsByQuestionnaireCodeAndIdNot(String questionnaireCode, Long id);

    List<Question> findByQuestionnaire_Id(Long questionnaireId);
}
