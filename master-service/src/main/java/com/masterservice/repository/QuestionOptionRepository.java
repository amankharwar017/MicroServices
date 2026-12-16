
package com.masterservice.repository;

import com.masterservice.entity.QuestionOption;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionOptionRepository extends JpaRepository<QuestionOption, Long> {

    List<QuestionOption> findByQuestion_IdOrderByDisplayOrderAsc(Long questionId);
    List<QuestionOption> findByQuestion_IdInAndActiveTrueOrderByDisplayOrderAsc(
            List<Long> questionIds
    );
}
