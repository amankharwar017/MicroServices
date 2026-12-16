
package com.masterservice.repository;

import com.masterservice.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionRepository extends JpaRepository<Question, Long> {

    List<Question> findByQuestionnaire_IdOrderByDisplayOrderAsc(Long questionnaireId);

    List<Question> findByParentQuestion_IdOrderByDisplayOrderAsc(Long parentQuestionId);

    List<Question> findByQuestionnaire_IdAndActiveTrueOrderByDisplayOrderAsc(Long questionnaireId);
}
