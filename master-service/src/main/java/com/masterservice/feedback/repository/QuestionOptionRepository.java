
package com.masterservice.feedback.repository;

import com.masterservice.feedback.entity.QuestionOption;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionOptionRepository extends JpaRepository<QuestionOption, Long> {

    List<QuestionOption> findByQuestion_IdOrderByDisplayOrderAsc(Long questionId);
}
