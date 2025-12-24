import React, { useState } from "react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from "@hello-pangea/dnd";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreVertical, MessageSquare, Phone, Mail } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Lead, LeadStage, LEAD_STAGES } from "@/types/lead";
import {
  updateLeadStage,
  assignLead,
  addLeadNote,
} from "@/services/leadService";
import { useAuth } from "@/context/AuthContext";

interface LeadsKanbanProps {
  leads: Record<LeadStage, Lead[]>;
  onLeadUpdated: () => Promise<void>;
}

export const LeadsKanban: React.FC<LeadsKanbanProps> = ({
  leads,
  onLeadUpdated,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [note, setNote] = useState("");
  const { user } = useAuth();

  // Clean up any unused state
  const [isAddingNote, setIsAddingNote] = useState(false);

  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;
    if (source.droppableId === destination.droppableId) return;

    try {
      const leadId = draggableId;
      const newStage = destination.droppableId as LeadStage;

      // Find the lead being moved
      const sourceStage = source.droppableId as LeadStage;
      const leadToMove = leads[sourceStage]?.find((lead) => lead.id === leadId);

      if (!leadToMove) return;

      // Update the lead's stage in the database
      await updateLeadStage(leadId, newStage);

      // Let the parent component know to refresh the leads
      await onLeadUpdated();
    } catch (error) {
      console.error("Error updating lead stage:", error);
      // Let the parent component know to refresh the leads
      await onLeadUpdated();
    }
  };

  const handleAssignLead = async (
    leadId: string,
    assignedTo: string | null
  ) => {
    try {
      await assignLead(leadId, assignedTo);
      await onLeadUpdated();
    } catch (error) {
      console.error("Error assigning lead:", error);
    }
  };

  const handleAddNote = async () => {
    if (!activeLead || !note.trim()) return;

    setIsAddingNote(true);
    try {
      await addLeadNote(activeLead.id, note);
      setNote("");
      setActiveLead(null);
      await onLeadUpdated();
    } catch (error) {
      console.error("Error adding note:", error);
    } finally {
      setIsAddingNote(false);
    }
  };

  const getStageTitle = (stage: LeadStage): string => {
    const titles: Record<LeadStage, string> = {
      new: "New",
      contacted: "Contacted",
      qualified: "Qualified",
      proposal: "Proposal",
      won: "Won",
      lost: "Lost",
    };
    return titles[stage] || stage;
  };

  // Helper function to get user initials
  const getInitials = (name: string = ""): string => {
    if (!name) return "??";
    return name
      .split(" ")
      .filter((part) => part.length > 0)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  // Filter out leads that don't have a valid stage
  const getLeadsForStage = (stage: LeadStage): Lead[] => {
    return leads[stage] || [];
  };

  // Handle stage update
  const handleStageChange = async (leadId: string, newStage: LeadStage) => {
    try {
      await updateLeadStage(
        leadId,
        newStage,
        user?.uid,
        user?.displayName || "User"
      );
      await onLeadUpdated();
    } catch (error) {
      console.error("Error updating lead stage:", error);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b">
        <h2 className="text-2xl font-bold">Leads Pipeline</h2>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex-1 overflow-x-auto p-4">
          <div className="flex space-x-4 min-w-max">
            {LEAD_STAGES.map((stage) => (
              <div key={stage} className="w-80 flex-shrink-0">
                <Card>
                  <CardHeader className="p-4 border-b">
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-sm font-medium">
                        {getStageTitle(stage)} ({getLeadsForStage(stage).length}
                        )
                      </CardTitle>
                      {stage === "new" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                        >
                          <span>+</span>
                          <span className="ml-2">Add Lead</span>
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <Droppable droppableId={stage} key={stage}>
                    {(provided, snapshot) => (
                      <CardContent
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`p-2 space-y-2 min-h-[100px] ${
                          snapshot.isDraggingOver ? "bg-gray-50" : ""
                        }`}
                      >
                        {getLeadsForStage(stage).map((lead, index) => (
                          <Draggable
                            key={lead.id}
                            draggableId={lead.id}
                            index={index}
                          >
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className={`border rounded-lg p-3 bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer ${
                                  snapshot.isDragging
                                    ? "ring-2 ring-blue-500"
                                    : ""
                                }`}
                                onClick={() => setActiveLead(lead)}
                              >
                                <div className="flex justify-between items-start mb-2">
                                  <div className="font-medium">{lead.name}</div>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6"
                                      >
                                        <MoreVertical className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem>Edit</DropdownMenuItem>
                                      <DropdownMenuItem>
                                        Delete
                                      </DropdownMenuItem>
                                      <DropdownMenuItem>
                                        Add Note
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                                <div className="text-sm text-gray-500 mb-2">
                                  {lead.interestedProjectName || "No project"}
                                </div>
                                <div className="flex items-center justify-between text-xs text-gray-500">
                                  <div className="flex items-center space-x-1">
                                    <Phone className="h-3 w-3" />
                                    <span>{lead.phone || "No phone"}</span>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <Mail className="h-3 w-3" />
                                    <span>{lead.email || "No email"}</span>
                                  </div>
                                </div>
                                <div className="mt-2 flex justify-between items-center">
                                  <div className="flex -space-x-2">
                                    {lead.assignedTo && (
                                      <Avatar className="h-6 w-6 border-2 border-white">
                                        <AvatarFallback>
                                          {getInitials(
                                            lead.assignedToName || ""
                                          )}
                                        </AvatarFallback>
                                      </Avatar>
                                    )}
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <MessageSquare className="h-3 w-3" />
                                    <span className="text-xs">
                                      {lead.notes?.split("\n").length || 0}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </CardContent>
                    )}
                  </Droppable>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </DragDropContext>

      {/* Lead Details Sidebar */}
      {activeLead && (
        <div className="fixed inset-y-0 right-0 w-96 bg-white shadow-lg border-l z-10 flex flex-col">
          <div className="p-4 border-b flex justify-between items-center">
            <h3 className="text-lg font-medium">Lead Details</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveLead(null)}
            >
              Close
            </Button>
          </div>

          <div className="p-4 space-y-4 overflow-y-auto flex-1">
            <div className="flex items-center space-x-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback>{getInitials(activeLead.name)}</AvatarFallback>
              </Avatar>
              <div>
                <h4 className="font-medium">{activeLead.name}</h4>
                <p className="text-sm text-gray-500">{activeLead.email}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div>
                <label className="text-xs text-gray-500">Status</label>
                <select
                  value={activeLead.stage}
                  onChange={(e) => {
                    const newStage = e.target.value as LeadStage;
                    setActiveLead({ ...activeLead, stage: newStage });
                    handleStageChange(activeLead.id, newStage);
                  }}
                  className="border rounded p-1 text-sm"
                >
                  {LEAD_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {getStageTitle(stage)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-500">Assigned To</label>
                <select
                  value={activeLead.assignedTo || ""}
                  onChange={(e) =>
                    handleAssignLead(activeLead.id, e.target.value || null)
                  }
                  className="border rounded p-1 text-sm w-full"
                >
                  <option value="">Unassigned</option>
                  {user && (
                    <option value={user.uid}>{user.displayName || "Me"}</option>
                  )}
                </select>
              </div>
            </div>

            <div className="border-t pt-4">
              <h5 className="font-medium mb-2">Add Note</h5>
              <div className="space-y-2">
                <Input
                  placeholder="Add a note..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <div className="flex justify-end">
                  <Button size="sm" onClick={handleAddNote}>
                    Save Note
                  </Button>
                </div>
              </div>
            </div>

            {/* Activity Feed */}
            <div className="border-t pt-4">
              <h5 className="font-medium mb-2">Activity</h5>
              <div className="space-y-4">
                {activeLead.notes ? (
                  <div className="text-sm text-gray-500">
                    {activeLead.notes}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">No activity yet</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeadsKanban;
