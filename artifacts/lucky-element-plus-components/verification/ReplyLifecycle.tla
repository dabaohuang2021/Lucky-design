-------------------------- MODULE ReplyLifecycle --------------------------
EXTENDS TLC

VARIABLES mail, dirty, attachment, confirm, lost
vars == <<mail, dirty, attachment, confirm, lost>>

Init == /\ mail = FALSE /\ dirty = FALSE /\ attachment = FALSE
        /\ confirm = FALSE /\ lost = FALSE

Open == /\ ~mail /\ mail' = TRUE
        /\ UNCHANGED <<dirty, attachment, confirm, lost>>
Edit == /\ mail /\ ~attachment /\ ~confirm /\ dirty' = TRUE
        /\ UNCHANGED <<mail, attachment, confirm, lost>>
Preview == /\ mail /\ ~confirm /\ attachment' = TRUE
           /\ UNCHANGED <<mail, dirty, confirm, lost>>
CloseAttachment == /\ attachment /\ attachment' = FALSE
                   /\ UNCHANGED <<mail, dirty, confirm, lost>>
RequestClose == /\ mail /\ ~attachment /\ ~confirm
                /\ IF dirty
                   THEN /\ confirm' = TRUE /\ UNCHANGED <<mail, dirty>>
                   ELSE /\ mail' = FALSE /\ UNCHANGED <<dirty, confirm>>
                /\ UNCHANGED <<attachment, lost>>
KeepEditing == /\ confirm /\ confirm' = FALSE
               /\ UNCHANGED <<mail, dirty, attachment, lost>>
Discard == /\ confirm /\ mail' = FALSE /\ dirty' = FALSE /\ confirm' = FALSE
           /\ UNCHANGED <<attachment, lost>>
Validate == /\ mail /\ ~attachment /\ ~confirm
            /\ UNCHANGED vars

Next == Open \/ Edit \/ Preview \/ CloseAttachment \/ RequestClose
        \/ KeepEditing \/ Discard \/ Validate
Spec == Init /\ [][Next]_vars
TypeOK == /\ mail \in BOOLEAN /\ dirty \in BOOLEAN /\ attachment \in BOOLEAN
          /\ confirm \in BOOLEAN /\ lost \in BOOLEAN
ChildRequiresParent == (attachment \/ confirm) => mail
ExclusiveChildren == ~(attachment /\ confirm)
ClosedIsClean == ~mail => ~dirty
NoUnconfirmedLoss == ~lost

\* Deliberately broken action, used only to check that invariants catch a bypass.
UnsafeClose == /\ mail /\ ~attachment /\ ~confirm
               /\ mail' = FALSE /\ dirty' = FALSE
               /\ lost' = (lost \/ dirty)
               /\ UNCHANGED <<attachment, confirm>>
UnsafeSpec == Init /\ [][Next \/ UnsafeClose]_vars
=============================================================================
