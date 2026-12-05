"use client";

import LoadingIndicator from "@/app/components/LoadingIndicator";
import { ChangeEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaPlus } from "react-icons/fa";
import { IoTrash } from "react-icons/io5";
import FilledButton from "@/app/components/Buttons";
import {
  deleteVirtaPlanning,
  getVirtaPlanningGroups,
  saveVirtaPlanningGroup,
  updateVirtaPlanning,
} from "@/app/actions";
import { VirtaPlanningType } from "@/app/components/Types";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import { MdOutlineEdit, MdOutlineToday } from "react-icons/md";
import { addYears, subYears } from "date-fns";

type PropsType = {
  admin: boolean;
};

const VirtaPlanningForm: React.FC<PropsType> = ({ admin }) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  const currentYear = currentDate.getFullYear();
  const thisYear = new Date().getFullYear();

  const [loading, setLoading] = useState<boolean>(true);

  const [showAddPlanningGroupForm, setShowAddPlanningGroupForm] =
    useState<boolean>(false);

  const [planningGroups, setPlanningGroups] = useState<VirtaPlanningType[]>([]);
  const [newGroup, setNewGroup] = useState<VirtaPlanningType | null>(null);

  const [showConfirmation, setShowConfirmation] = useState<boolean>(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [showEdit, setShowEdit] = useState<boolean>(false);
  const [editRowId, setEditRowId] = useState<string | null>(null); // Track the row being edited
  const [editedPlanningGroup, setEditedPlanningGroup] =
    useState<VirtaPlanningType | null>(null);

  useEffect(() => {
    const fetchPlanningGroupsData = async () => {
      try {
        const planningGroupsData = await getVirtaPlanningGroups();
        if (planningGroupsData !== undefined) {
          if ("error" in planningGroupsData) {
            toast.error(planningGroupsData.error, { id: "fetchError" });
          } else {
            const planningGroupsArray: VirtaPlanningType[] =
              planningGroupsData.map((doc) => {
                let organisers: string[] = [];

                const storedOrganisers = (doc as any).organisers;

                if (typeof storedOrganisers === "string" && storedOrganisers) {
                  try {
                    const parsed = JSON.parse(storedOrganisers);

                    organisers = Array.isArray(parsed)
                      ? parsed.filter(
                          (name): name is string => typeof name === "string",
                        )
                      : [storedOrganisers];
                  } catch {
                    // Support older records containing a plain string
                    organisers = [storedOrganisers];
                  }
                } else if (Array.isArray(storedOrganisers)) {
                  // Support records that already contain an array
                  organisers = storedOrganisers.filter(
                    (name): name is string => typeof name === "string",
                  );
                }

                return {
                  ...doc,
                  organisers,
                };
              });
            setPlanningGroups(planningGroupsArray);
            setLoading(false);
          }
        }
      } catch (error: any) {
        toast.error("Jotain meni vikaan!\nYritä myöhemmin uudestaan.", {
          id: "fetchError2",
        });
      }
    };
    fetchPlanningGroupsData();
  }, []);

  const filteredPlanningGroups = planningGroups.filter((file) => {
    const year = parseInt(file.date.split("-")[0]);
    return year === currentYear;
  });

  const latestYear = planningGroups.reduce((latest, group) => {
    const year = parseInt(group.date.split("-")[0], 10);
    return year > latest ? year : latest;
  }, thisYear);

  const handleOrganiserChange = (index: number, value: string) => {
    if (showEdit) {
      setEditedPlanningGroup((prev) => {
        if (!prev) return null;

        const updatedOrganisers = [...(prev.organisers || [])];
        updatedOrganisers[index] = value;

        return {
          ...prev,
          organisers: updatedOrganisers,
        };
      });
    } else {
      setNewGroup((prev) => {
        if (!prev) return null;

        const updatedOrganisers = [...(prev.organisers || [])];
        updatedOrganisers[index] = value;

        return {
          ...prev,
          organisers: updatedOrganisers,
        };
      });
    }
  };

  const addOrganiser = () => {
    if (showEdit) {
      setEditedPlanningGroup((prev) => ({
        ...(prev as VirtaPlanningType),
        organisers: [...(prev?.organisers || []), ""],
      }));
    } else {
      setNewGroup((prev) => ({
        ...(prev as VirtaPlanningType),
        organisers: [...(prev?.organisers || []), ""],
      }));
    }
  };

  const removeOrganiser = (index: number) => {
    if (showEdit) {
      setEditedPlanningGroup((prev) => {
        if (!prev) return null;

        return {
          ...prev,
          organisers: (prev.organisers || []).filter((_, i) => i !== index),
        };
      });
    } else {
      setNewGroup((prev) => {
        if (!prev) return null;

        return {
          ...prev,
          organisers: (prev.organisers || []).filter((_, i) => i !== index),
        };
      });
    }
  };

  const handleDelete = (groupId: string | null) => {
    if (groupId !== null) {
      setShowConfirmation(true);
      setDeleteId(groupId);
    }
  };

  const cancelDelete = () => {
    setShowConfirmation(false);
    setDeleteId(null);
  };

  const confirmDelete = async () => {
    if (deleteId) {
      const deleteOk = await deleteVirtaPlanning(deleteId);
      if (deleteOk) {
        // Remove the deleted planning group from the state
        setPlanningGroups((prevPlanningGroups) =>
          prevPlanningGroups.filter((group) => group.id !== deleteId),
        );
        // Hide the confirmation dialog
        setShowConfirmation(false);
      } else {
        toast.error(deleteOk, { id: "delError" });
        return;
      }
    }
  };

  const handleEdit = (group: VirtaPlanningType) => {
    setShowEdit(!showEdit);
    setEditRowId(group.id);

    setEditedPlanningGroup({ ...group });
  };

  const cancelEdit = () => {
    setShowEdit(false);
    setEditRowId(null);
    setEditedPlanningGroup(null);
  };

  const saveEditedPlanningGroup = async () => {
    if (editedPlanningGroup && editRowId !== null) {
      const saveOk = await updateVirtaPlanning(editedPlanningGroup);
      if (saveOk) {
        // Update existing planningGroup with the updated one
        setPlanningGroups((prevPlanningGroups) => {
          const sortedPlanningGroups = [...prevPlanningGroups]
            .map((group) =>
              group.id === editedPlanningGroup.id ? editedPlanningGroup : group,
            )
            // Sort the planningGroups by date
            .sort((a, b) => {
              const dateA = new Date(a.date);
              const dateB = new Date(b.date);
              return dateA.getTime() - dateB.getTime();
            });
          return sortedPlanningGroups;
        });
        setShowEdit(false);
        setEditRowId(null);
        setEditedPlanningGroup(null);
        toast.success("Muutokset tallennettu!");
      } else {
        toast.error("Muutosten tallentaminen epäonnistui", { id: "saveError" });
      }
    }
  };

  const cancel = () => {
    setNewGroup(null);
    setShowAddPlanningGroupForm(false);
  };

  // Save virta planning group data to Supabase
  const savePlanningGroup = async () => {
    if (!newGroup?.date) {
      toast.error("Täytä ainakin pakolliset kentät!");
      return;
    }

    const saveOk = await saveVirtaPlanningGroup(newGroup);
    if (saveOk) {
      // Update the planningGroups state with the new planningGroup
      setPlanningGroups((prevPlanningGroups) => {
        // Create new planningGroup object with saved data
        const updatedPlanningGroups = [...prevPlanningGroups, newGroup];

        // Sort the updated array by date
        const sortedPlanningGroups = updatedPlanningGroups.sort((a, b) => {
          const dateA = new Date(a.date);
          const dateB = new Date(b.date);
          return dateA.getTime() - dateB.getTime();
        });

        // Update the state with the sorted array
        return sortedPlanningGroups;
      });

      // Clear the form and reset the state
      setNewGroup(null);
      setShowAddPlanningGroupForm(false);
      toast.success("Tietojen tallentaminen onnistui!");
    } else {
      toast.error(saveOk, { id: "saveError" });
      return;
    }
  };

  const handleInputChange =
    (fieldName: keyof VirtaPlanningType) =>
    (e: ChangeEvent<HTMLInputElement>) => {
      if (showEdit && editRowId !== null) {
        setEditedPlanningGroup((prevGroup) => ({
          ...(prevGroup as VirtaPlanningType),
          [fieldName]: e.target.value,
        }));
      } else {
        setNewGroup((prevGroup) => ({
          ...(prevGroup as VirtaPlanningType),
          [fieldName]: e.target.value,
        }));
      }
    };

  const goToPreviousYear = () => {
    setCurrentDate(subYears(currentDate, 1));
  };

  const goToNextYear = () => {
    setCurrentDate(addYears(currentDate, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  if (loading) {
    return <LoadingIndicator />;
  }

  return (
    <div className="container p-8 lg:p-16">
      {/*---Virta PlanningGroups---*/}
      <div className="mb-8">
        <div className="mb-4 flex justify-center gap-4 md:gap-8 col-span-9 md:col-span-10">
          <button
            onClick={goToPreviousYear}
            className="cursor-pointer flex items-center justify-center h-8 w-8 rounded-full hover:bg-grey hover:text-background"
          >
            <IoIosArrowBack className="text-2xl" />
          </button>
          <div className="flex gap-2">
            <h1 className="text-center">Virtatyöryhmät {currentYear}</h1>
            <button
              onClick={goToToday}
              className="cursor-pointer flex items-center justify-center h-8 w-8 rounded-full hover:bg-grey hover:text-background"
            >
              <MdOutlineToday className="text-2xl" />
            </button>
          </div>
          {currentYear < latestYear ? (
            <button
              onClick={goToNextYear}
              className="cursor-pointer flex items-center justify-center h-8 w-8 rounded-full hover:bg-grey hover:text-background"
            >
              <IoIosArrowForward className="text-2xl" />
            </button>
          ) : (
            <div className="flex items-center justify-center h-8 w-8 rounded-full text-greylight">
              <IoIosArrowForward className="text-2xl" />
            </div>
          )}
        </div>
        <div className="md:mx-8">
          <table className="mb-8">
            <thead>
              <tr>
                <th scope="col"></th>
                <th scope="col">Päivämäärä</th>
                <th scope="col">Puheenjohtaja</th>
                <th scope="col">Työryhmä</th>
                {admin && <th scope="col">Muokkaa</th>}
              </tr>
            </thead>
            <tbody>
              {filteredPlanningGroups.map((planningGroup, index) => {
                const [year, month, day] = planningGroup.date.split("-");
                const date = `${day}.${month}.${year}`;
                const fileNum = index + 1;
                return (
                  <tr key={index}>
                    <td className="whitespace-nowrap bg-orange text-white text-left font-bold">
                      Virta {fileNum}
                    </td>
                    <td>
                      {showEdit && editRowId === planningGroup.id ? (
                        <div className="border border-grey bg-white rounded-lg py-1 px-4">
                          <input
                            type="date"
                            value={editedPlanningGroup?.date || ""}
                            onChange={handleInputChange("date")}
                          />
                        </div>
                      ) : (
                        date
                      )}
                    </td>
                    <td>
                      {showEdit && editRowId === planningGroup.id ? (
                        <input
                          className="border border-grey bg-white rounded-lg py-1 px-4"
                          type="text"
                          value={editedPlanningGroup?.chair || ""}
                          onChange={handleInputChange("chair")}
                        />
                      ) : (
                        planningGroup.chair
                      )}
                    </td>
                    <td>
                      {showEdit && editRowId === planningGroup.id ? (
                        <div className="flex flex-col gap-1">
                          {(editedPlanningGroup?.organisers || []).map(
                            (organiser, organiserIndex) => (
                              <div
                                key={organiserIndex}
                                className="flex gap-2 items-center"
                              >
                                <input
                                  className="border border-grey bg-white rounded-lg py-1 px-4"
                                  type="text"
                                  value={organiser}
                                  onChange={(e) =>
                                    handleOrganiserChange(
                                      organiserIndex,
                                      e.target.value,
                                    )
                                  }
                                  placeholder="Etunimi Sukunimi"
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    removeOrganiser(organiserIndex)
                                  }
                                  className="text-grey hover:text-orange"
                                >
                                  <IoTrash className="text-xl" />
                                </button>
                              </div>
                            ),
                          )}

                          <button
                            type="button"
                            onClick={addOrganiser}
                            className="flex items-center gap-2 text-blue hover:text-orange mt-1"
                          >
                            <FaPlus />
                            Lisää
                          </button>
                        </div>
                      ) : (
                        <div>
                          {(planningGroup.organisers || [])
                            .filter(Boolean)
                            .join(", ")}
                        </div>
                      )}
                    </td>

                    {admin && (
                      <td>
                        {showEdit && editRowId === planningGroup.id ? (
                          <div>
                            <button
                              className="mr-2 p-1 py-1 px-3 mb-1 rounded-lg text-grey border-2 border-grey hover:text-white hover:bg-grey active:text-white active:bg-grey"
                              onClick={cancelEdit}
                            >
                              Peru
                            </button>
                            <button
                              className="py-1 px-3 rounded-lg text-green border-2 border-green hover:text-white hover:bg-green active:text-white active:bg-green"
                              onClick={saveEditedPlanningGroup}
                            >
                              Tallenna
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <IoTrash
                              onClick={() => handleDelete(planningGroup.id)}
                              className="cursor-pointer hover:text-orange text-grey text-2xl"
                            />
                            <MdOutlineEdit
                              onClick={() => handleEdit(planningGroup)}
                              className="cursor-pointer hover:text-orange text-grey text-2xl"
                            />
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {showConfirmation && admin && (
            <div className="fixed top-0 left-0 w-full h-full bg-gray-500 bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white p-8 rounded-lg shadow-lg">
                <h2 className="text-xl mb-4">
                  Haluatko varmasti poistaa tämän harjoituksen?
                </h2>
                <div className="flex justify-end gap-2">
                  <FilledButton
                    onClick={cancelDelete}
                    title="Peruuta"
                    color="grey"
                  />
                  <FilledButton
                    onClick={confirmDelete}
                    title="OK"
                    color="orange"
                  />
                </div>
              </div>
            </div>
          )}
          <div className="flex justify-end">
            {admin && (
              <FilledButton
                onClick={() =>
                  setShowAddPlanningGroupForm(!showAddPlanningGroupForm)
                }
                icon={<FaPlus />}
                title="Lisää virta"
                color="blue"
              />
            )}
          </div>
          {showAddPlanningGroupForm && admin && (
            <div className="my-4 bg-white rounded-lg p-4 border border-grey">
              <>
                <h2 className="mb-2 text-blue">Lisää virtatyöryhmä</h2>
                {/*---Date---*/}
                <div className="flex flex-col lg:w-2/3">
                  <div className="flex gap-1">
                    <label className="font-bold">Virtapäivä</label>
                    <p className="text-orange">*</p>
                  </div>
                  <div className="col-span-6 border border-grey bg-white rounded-lg py-1 px-4 mb-2">
                    <input
                      id="dateVirta"
                      name="dateVirta"
                      aria-label="Date of the virta"
                      type="date"
                      onChange={handleInputChange("date")}
                    />
                  </div>
                </div>

                {/*---Chair of the virta planning group---*/}
                <div className="flex flex-col lg:w-2/3">
                  <label className="font-bold">Puheenjohtaja</label>
                  <input
                    id="chair"
                    className="border border-grey bg-white rounded-lg py-1 px-4 mb-2"
                    type="text"
                    name="chair"
                    placeholder="Etunimi Sukunimi"
                    onChange={handleInputChange("chair")}
                    required
                  />
                </div>

                {/*---Organisers---*/}
                <div className="flex flex-col lg:w-2/3 mb-4">
                  <label className="font-bold mb-1">Työryhmä</label>

                  {(newGroup?.organisers || []).map((organiser, index) => (
                    <div key={index} className="flex gap-2 items-center mb-2">
                      <input
                        className="border border-grey bg-white rounded-lg py-1 px-4 flex-1"
                        type="text"
                        value={organiser}
                        onChange={(e) =>
                          handleOrganiserChange(index, e.target.value)
                        }
                        placeholder="Etunimi Sukunimi"
                      />

                      <button
                        type="button"
                        onClick={() => removeOrganiser(index)}
                        className="text-grey hover:text-orange"
                      >
                        <IoTrash className="text-xl" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addOrganiser}
                    className="flex items-center gap-2 text-blue hover:text-orange mt-1"
                  >
                    <FaPlus />
                    Lisää
                  </button>
                </div>

                {/*---Save or cancel---*/}
                <div className="flex justify-end lg:w-2/3 mt-4 gap-2">
                  <FilledButton onClick={cancel} title="Peruuta" color="grey" />
                  <FilledButton
                    onClick={savePlanningGroup}
                    title="Tallenna"
                    color="orange"
                  />
                </div>
              </>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VirtaPlanningForm;
