package com.masterservice.repository;

import com.masterservice.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findBySectionIdAndParentQuestionIsNullOrderByDisplayOrderAsc(Long sectionId);
    List<Question> findByParentQuestionIdOrderByDisplayOrderAsc(Long parentQuestionId);
}
