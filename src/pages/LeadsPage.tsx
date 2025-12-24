import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LeadsKanban } from "@/components/leads/LeadsKanban";
import { AddLeadForm } from "@/components/leads/AddLeadForm";
import { Loader2 } from "lucide-react";
import { Lead, LeadStage } from "@/types/lead";
import { getLeads } from "@/services/leadService";

export default function LeadsPage() {
  const { user, signOut } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [leads, setLeads] = useState<Record<LeadStage, Lead[]>>({
    new: [],
    contacted: [],
    qualified: [],
    proposal: [],
    won: [],
    lost: [],
  });

  const loadLeads = async () => {
    try {
      setIsLoading(true);
      const fetchedLeads = await getLeads();

      // Group leads by stage
      const groupedLeads = fetchedLeads.reduce((acc, lead) => {
        acc[lead.stage] = [...(acc[lead.stage] || []), lead];
        return acc;
      }, {} as Record<LeadStage, Lead[]>);

      // Ensure all stages exist in the grouped leads
      const stagedLeads = {
        new: groupedLeads.new || [],
        contacted: groupedLeads.contacted || [],
        qualified: groupedLeads.qualified || [],
        proposal: groupedLeads.proposal || [],
        won: groupedLeads.won || [],
        lost: groupedLeads.lost || [],
      };

      setLeads(stagedLeads);
    } catch (error) {
      console.error("Error loading leads:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleLeadAdded = () => {
    // This will trigger a refresh of the leads
    setLeads({
      new: [],
      contacted: [],
      qualified: [],
      proposal: [],
      won: [],
      lost: [],
    });
    loadLeads();
  };

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Leads Management</h1>
        <div className="flex space-x-2">
          <AddLeadForm onLeadAdded={handleLeadAdded} />
          <Button variant="outline" onClick={signOut}>
            Sign Out
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Leads Pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <LeadsKanban leads={leads} onLeadUpdated={loadLeads} />
        </CardContent>
      </Card>
    </div>
  );
}
