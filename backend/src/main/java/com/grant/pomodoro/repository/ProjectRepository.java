package com.grant.pomodoro.repository;
import com.grant.pomodoro.model.Project; // import the Project class
import org.springframework.data.jpa.repository.JpaRepository; // import JpaRepository
import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long>
{
    List<Project> findByDeviceId(String deviceId);
    Optional<Project> findByIdAndDeviceId(Long id, String deviceId);
    // tells spring to manage entities of type Project with primary keys of type Long
}
