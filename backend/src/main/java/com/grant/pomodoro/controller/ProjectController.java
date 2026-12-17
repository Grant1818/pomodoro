package com.grant.pomodoro.controller;
import com.grant.pomodoro.model.Project; // import the Project class
import com.grant.pomodoro.repository.ProjectRepository; // import the ProjectRepository interface
import org.springframework.beans.factory.annotation.Autowired; // allow spring to create objects
import org.springframework.web.bind.annotation.*; // import rest api annotations
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;// Needed because findAll() returns a list


@RestController // marks this class as a REST API controller

@RequestMapping("/api/projects")// Every endpoint in this class starts with /api/projects

public class ProjectController 
{
    @Autowired // automatically creates a project repository object
    private ProjectRepository projectRepository;

    @GetMapping // handles GET requests to /api/projects
    public List<Project> getAllProjects(@RequestHeader("X-Device-Id") String deviceId)
    {
        return projectRepository.findByDeviceId(deviceId);
    }

    @PostMapping // handles POST requests to /api/projects
    public Project createProject(@RequestHeader("X-Device-Id") String deviceId, @RequestBody Project project)
    {
        project.setDeviceId(deviceId);
        return projectRepository.save(project); // saves the project to the database and returns the saved project
    }

    @GetMapping("/{id}")
    public Project getProjectById(@PathVariable Long id, @RequestHeader("X-Device-Id") String deviceId)
    {
        return findProject(id, deviceId);
    }       

    @PutMapping("/{id}/completePomodoro") // handles PUT requests to /api/projects/{id}/completePomodoro
    public Project completePomodoro(@PathVariable Long id, @RequestHeader("X-Device-Id") String deviceId)
    {
        // Look up the project in the database using its ID.
        // If no project exists with that ID, throw an exception.
        Project project = findProject(id, deviceId);
        // Get the current actualPomodoros value,
        // add 1 because a Pomodoro session was completed,
        // then save the new value into the object.
        boolean canIncrementPomodoro = project.getActualPomodoros() < project.getEstimatedPomodoros();
        int nextActualPomodoros = Math.min(
            project.getEstimatedPomodoros(),
            project.getActualPomodoros() + 1
        );
        project.setActualPomodoros(nextActualPomodoros);
        // Get the current totalTimeSpent value,
        // add 25 minutes because one Pomodoro was completed,
        // then save the new value into the object.
        if (canIncrementPomodoro) {
            project.setTotalTimeSpent(project.getTotalTimeSpent() + 25);
        }
        //save the updated project back to the database and return the updated project as json
        return projectRepository.save(project);
    }

    @DeleteMapping("/{id}") // handles DELETE requests to /api/projects/{id}
    public void deleteProject(@PathVariable Long id, @RequestHeader("X-Device-Id") String deviceId)
    {
        projectRepository.delete(findProject(id, deviceId));
    }

    @DeleteMapping // handles DELETE requests to /api/projects
    public void deleteAllProjects(@RequestHeader("X-Device-Id") String deviceId)
    {
        projectRepository.deleteAll(projectRepository.findByDeviceId(deviceId));
    }

    @PutMapping("/{id}") // handles PUT requests to /api/projects/{id}
    public Project updateProject(@PathVariable Long id, @RequestHeader("X-Device-Id") String deviceId, @RequestBody Project updatedProject)
    {
        // Look up the project in the database using its ID.
        // If no project exists with that ID, throw an exception.
        Project project = findProject(id, deviceId);
        // Update the project's name, estimatedPomodoros
        // with the values from the updatedProject object sent in the request body.
        project.setName(updatedProject.getName());
        project.setEstimatedPomodoros(updatedProject.getEstimatedPomodoros());
        project.setActualPomodoros(updatedProject.getActualPomodoros());
        project.setTotalTimeSpent(updatedProject.getTotalTimeSpent());
        return projectRepository.save(project);
    }

    private Project findProject(Long id, String deviceId)
    {
        return projectRepository.findByIdAndDeviceId(id, deviceId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
    }

}
