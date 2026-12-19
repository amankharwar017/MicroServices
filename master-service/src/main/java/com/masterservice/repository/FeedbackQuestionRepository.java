package com.masterservice.repository;

import com.masterservice.entity.FeedbackQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeedbackQuestionRepository extends JpaRepository<FeedbackQuestion, Long> {
    List<FeedbackQuestion> findBySectionIdAndParentQuestionIsNullOrderByDisplayOrderAsc(Long sectionId);
    List<FeedbackQuestion> findByParentQuestionIdOrderByDisplayOrderAsc(Long parentQuestionId);
}
