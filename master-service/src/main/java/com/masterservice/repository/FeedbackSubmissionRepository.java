
package com.masterservice.repository;

import com.masterservice.entity.FeedbackSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FeedbackSubmissionRepository extends JpaRepository<FeedbackSubmission, Long> {

    boolean existsByInvitation_Id(Long invitationId);
}
